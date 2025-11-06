"use client"
import { useState } from "react";
import Input from "./input";
import { CARD_REGEX, months, years } from "@/utils/data";
import Button from "./button";
import Oval from "react-loading-icons/dist/esm/components/oval";
import { FaLock, FaLongArrowAltRight } from "react-icons/fa";
import { InvoiceData } from "@/utils/interfaces/interfaces";
import { useRouter } from "next/navigation";
import { homePageRoute } from "@/utils/routeMap";

export interface InvoicePaymentDetails {
    cardNumber: string,
    expiryMonth: string,
    expiryYear: string
}

export default function PayInvoiceGateway({ onClose, invoiceData } : { onClose: any, invoiceData: InvoiceData }){
    const router = useRouter()

    const [ paymentDetails, setPaymentDetails ] = useState<InvoicePaymentDetails>({ cardNumber: "", expiryMonth: "", expiryYear: ""})
    const [ inputIsInvalid, setInputIsInvalid ] = useState({ cardNumber: false, expiryMonth: false, expiryYear: false })
    const [ error, setError ] = useState("")
    const [ isLoading, setIsLoading ] = useState(false)
    const [ onSuccess, setOnSuccess ] = useState(false)

    const handleSubmitDetails = async () => {
        const newValidationState: any = {}

        Object.entries(paymentDetails).forEach(([key, value]) => {
            newValidationState[key] = !value || value.toString().trim() === ""
        })

        if (paymentDetails.cardNumber && !CARD_REGEX.test(paymentDetails.cardNumber)){
            newValidationState.cardNumber = true
        }

        setInputIsInvalid(newValidationState)

        const allValid = !Object.entries(newValidationState).some(([_, value]) => value === true)

        if (allValid) {
            setError("")
            setIsLoading(true)
            try {
                const response = await fetch("/api/invoice-payment", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ invoiceData, paymentDetails })
                })
                const data = await response.json()

                if (!response.ok){
                    setError(data.message || "An unknown error occurred.")
                } else {
                    setOnSuccess(true)
                    // await sendSubscriptionEmail(paymentDetails?.email, paymentDetails?.firstName, plan, "confirmation")
                    router.push(homePageRoute)
                }
            } catch (error) {
                console.error("Network error:", error);
                setError("Unable to connect to server. Please try again.");
            } finally {
                setIsLoading(false)
            }
        } else {
            setError("All inputs must be accurately provided")
            console.log("Theres an error");
        }
    }


    return (
        <>
            {!onSuccess && <div className="text-black w-full space-y-5">
                <div className="flex flex-col items-center text-center">
                    <div className="flex items-center gap-2 text-green-700 font-semibold">
                        <FaLock />
                        <span>Secure Payment Gateway</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                        Your card details are fully encrypted and never shared.
                    </p>
                </div>
                <div>
                    <Input inputIsInvalid={inputIsInvalid?.cardNumber} value={paymentDetails?.cardNumber} onChange={(e) => setPaymentDetails((prev: InvoicePaymentDetails) => ({...prev, cardNumber: e.target.value}))} placeholder={("0".repeat(4) + ' ').repeat(4)} />
                </div>
                <div className="flex items-center gap-5 *:w-full">
                    <div className="flex items-center gap-5 text-xs">
                        <select name="customerType" id="customerType" style={{ borderColor: inputIsInvalid?.expiryMonth ? "#c00000" : "#a6a09b" }} className="border border-stone-400 w-full px-2 py-3 outline-0 cursor-pointer rounded-md" 
                            value={paymentDetails?.expiryMonth} 
                            onChange={(e) => setPaymentDetails((prev: InvoicePaymentDetails) => ({...prev, expiryMonth: e.target.value}))}
                        >
                            <option value="" disabled>Month</option>
                            {months.map((item, idx) => (
                                <option key={idx} value={idx + 1}>{item}</option>
                            ))}
                        </select>
                    </div>
                    <div className="flex items-center gap-5 text-xs">
                        <select name="customerType" id="customerType" style={{ borderColor: inputIsInvalid?.expiryYear ? "#c00000" : "#a6a09b" }} className="border border-stone-400 w-full px-2 py-3 outline-0 cursor-pointer rounded-md" 
                            value={paymentDetails?.expiryYear} 
                            onChange={(e) => setPaymentDetails((prev: InvoicePaymentDetails) => ({...prev, expiryYear: e.target.value}))}
                        >
                            <option value="" disabled>Year</option>
                            {years.map((item, idx) => (
                                <option key={idx} value={item}>{item}</option>
                            ))}
                        </select>
                    </div>
                </div>
                <p className="text-red-500 text-xs">{error}</p>
                <div className="mt-7 " onClick={handleSubmitDetails}>
                    <Button bgColour="#000" title={<p className="flex items-center text-white gap-2 font-semibold">
                        {isLoading ? <Oval height={20} width={20} speed={.5} stroke="#2148C0" /> : <>Make Payment <FaLongArrowAltRight /></>}
                    </p>} />
                </div>
            </div>}
            {onSuccess && <div className="text-black h-72 w-full flex flex-col items-center justify-center gap-3">
                <span><svg width="25" height="25" viewBox="0 0 53 53" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="26.4987" cy="26.5001" r="25.5968" fill="url(#paint0_linear_6057_932)"/><path d="M38.7793 18.0479L22.9107 33.9164L15.6978 26.7034" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/><defs><linearGradient id="paint0_linear_6057_932" x1="4.23807" y1="85.9213" x2="95.9479" y2="75.8243" gradientUnits="userSpaceOnUse"><stop stopColor="#009689"/><stop offset="1" stopColor="#05DF72"/></linearGradient></defs></svg></span>
                <div className="text-2xl font-bold">Success!</div> 
                <p className="font-semibold">Payment successful</p>
                <p className="text-xs">Redirecting you to our hompage </p>
            </div>}
        </>
    )
}