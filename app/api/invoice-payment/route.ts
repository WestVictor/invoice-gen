import { InvoicePaymentDetails } from "@/components/pay-invoice-gateway";
import { PrismaClient } from "@/generated/prisma";
import { InvoiceData } from "@/utils/interfaces/interfaces";
import { NextRequest, NextResponse } from "next/server";

const prisma = new PrismaClient({
    datasources: {
        db: {
            url: process.env.PRISMA_DATABASE_URL
        }
    }
})

const acceptBlueUsername = process.env.ACCEPT_BLUE_USERNAME
const acceptBluePassword = process.env.ACCEPT_BLUE_PASSWORD
const acceptBlueToken = btoa(`${acceptBlueUsername}:${acceptBluePassword}`)

const verifyCardRoute = "https://api.sandbox.accept.blue/api/v2/transactions/verify"
const transactionChargeRoute = "https://api.sandbox.accept.blue/api/v2/transactions/charge"

export async function POST (request: NextRequest){
    try {
        const { invoiceData, paymentDetails } = await request.json()

        const invoice = await prisma.invoice.findFirst({
            where: {
                invoiceId: invoiceData.invoiceId
            }
        })

        if (invoice?.hasPaid){
            return NextResponse.json({ message: "Invoice already paid."}, { status: 400 })
        }
        
        const cardRef = await handleSaveCard(paymentDetails)
        await handleMakeTransaction(cardRef, invoiceData)

        await prisma.invoice.update({
            where: {
                invoiceId: invoiceData.invoiceId
            },
            data: {
                hasPaid: true
            }
        })

        return NextResponse.json({ message: "Success"}, { status: 200 })
    } catch (error: any) {
        console.error(`Server error: ${error}`)
        return NextResponse.json(
            { message: error.message || "There was an error" },
            { status: error.status || 500 }
        )
    }
}

const handleSaveCard = async (paymentDetails: InvoicePaymentDetails) => {
    const { cardNumber, expiryMonth, expiryYear } = paymentDetails

    const response = await fetch(verifyCardRoute, {
        method: "POST",
        headers: {
            "Authorization": `Basic ${acceptBlueToken}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            "card": cardNumber,
            "expiry_month": parseInt(expiryMonth),
            "expiry_year": parseInt(expiryYear),
            "save_card": true
        })
    })

    const data = await response.json()

    if (!response.ok){
        throw { status: response.status, message: data.error_message || "Failed to detect card details" }
    }

    if (!data.status.toLowerCase().includes("approved")){
        throw { status: 401, message: "Card details are not accurate" }
    } 

    return data.card_ref
}

const handleMakeTransaction = async (cardRef: string, invoiceData: InvoiceData) => {
    const { balance, invoiceNumber, invoiceTitle, fromName, fromBusiness, billToName } = invoiceData

    const response = await fetch(transactionChargeRoute, {
        method: "POST",
        headers: {
            "Authorization": `Basic ${acceptBlueToken}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            "amount": parseFloat(balance.toString()),
            "source": `tkn-${cardRef}`,
            "capture": true,
            "transaction_details": {
                "invoice_number": invoiceNumber,
                "description": `${invoiceTitle} from ${fromBusiness || fromName} billed to ${billToName}`
            }
        })
    })

    const data = await response.json()

    if (!response.ok){
        throw { status: response.status, message: data.error_message || "Failed to complete transaction" }
    }

    return data
}