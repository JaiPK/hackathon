
import SmsAndroid from 'react-native-get-sms-android';
import { PermissionsAndroid, Platform } from 'react-native';

export interface SmsMessage {
    _id: string;
    address: string;
    date: number;
    body: string;
}

export interface ParsedTransaction {
    date: string;
    amount: number;
    merchant_name: string;
    category: string;
    description: string;
    source: string;
}

// Demo data with realistic leak patterns - 25 transactions over 2 months
const MOCK_SMS_FOR_DEMO: SmsMessage[] = [
    // RECURRING SUBSCRIPTIONS (Major Leaks)
    // Netflix - monthly subscription ₹649
    { _id: "1", address: "SBIN", date: Date.now() - 86400000 * 60, body: "Debited Rs.649.00 on 15-11-25 to NETFLIX INDIA. Ref: NET001" },
    { _id: "2", address: "SBIN", date: Date.now() - 86400000 * 30, body: "Debited Rs.649.00 on 15-12-25 to NETFLIX INDIA. Ref: NET002" },
    { _id: "3", address: "SBIN", date: Date.now() - 86400000 * 2, body: "Debited Rs.649.00 on 13-01-26 to NETFLIX INDIA. Ref: NET003" },
    
    // Spotify Premium - monthly ₹119
    { _id: "4", address: "HDFCBK", date: Date.now() - 86400000 * 58, body: "Rs.119.00 debited from a/c **1234 on 18-11-25 to SPOTIFY. UPI-SPO001" },
    { _id: "5", address: "HDFCBK", date: Date.now() - 86400000 * 28, body: "Rs.119.00 debited from a/c **1234 on 18-12-25 to SPOTIFY. UPI-SPO002" },
    { _id: "6", address: "HDFCBK", date: Date.now() - 86400000 * 3, body: "Rs.119.00 debited from a/c **1234 on 12-01-26 to SPOTIFY. UPI-SPO003" },
    
    // Amazon Prime - monthly ₹299
    { _id: "7", address: "ICICIB", date: Date.now() - 86400000 * 55, body: "INR 299.00 debited on 20-11-25. Info: AMAZON PRIME VIDEO" },
    { _id: "8", address: "ICICIB", date: Date.now() - 86400000 * 25, body: "INR 299.00 debited on 20-12-25. Info: AMAZON PRIME VIDEO" },
    { _id: "9", address: "ICICIB", date: Date.now() - 86400000 * 1, body: "INR 299.00 debited on 14-01-26. Info: AMAZON PRIME VIDEO" },
    
    // MICRO-LEAKS (Small recurring expenses ₹1-50)
    // Daily parking fees
    { _id: "10", address: "PAYTM", date: Date.now() - 86400000 * 8, body: "Rs.15.00 debited from Paytm wallet on 07/01/26 for PARKING FEE" },
    { _id: "11", address: "PAYTM", date: Date.now() - 86400000 * 6, body: "Rs.20.00 debited from Paytm wallet on 09/01/26 for PARKING FEE" },
    { _id: "12", address: "PAYTM", date: Date.now() - 86400000 * 4, body: "Rs.15.00 debited from Paytm wallet on 11/01/26 for PARKING FEE" },
    { _id: "13", address: "PAYTM", date: Date.now() - 86400000 * 2, body: "Rs.20.00 debited from Paytm wallet on 13/01/26 for PARKING FEE" },
    
    // Small shop purchases (your example)
    { _id: "14", address: "HDFCBK", date: Date.now() - 86400000 * 7, body: "Sent Rs.10.00 to NANDHINI STORE on 08/01/26. Ref 001" },
    { _id: "15", address: "HDFCBK", date: Date.now() - 86400000 * 5, body: "Sent Rs.12.00 to NANDHINI STORE on 10/01/26. Ref 002" },
    { _id: "16", address: "HDFCBK", date: Date.now() - 86400000 * 1, body: "Sent Rs.10.00 to NANDHINI STORE on 14/01/26. Ref 003" },
    
    // Daily chai/coffee
    { _id: "17", address: "GPAY", date: Date.now() - 86400000 * 9, body: "Rs.25.00 paid to CHAI POINT via UPI on 06/01/26" },
    { _id: "18", address: "GPAY", date: Date.now() - 86400000 * 7, body: "Rs.30.00 paid to CHAI POINT via UPI on 08/01/26" },
    { _id: "19", address: "GPAY", date: Date.now() - 86400000 * 5, body: "Rs.25.00 paid to CHAI POINT via UPI on 10/01/26" },
    { _id: "20", address: "GPAY", date: Date.now() - 86400000 * 3, body: "Rs.30.00 paid to CHAI POINT via UPI on 12/01/26" },
    
    // Food Delivery (Category Spike - High Spending)
    { _id: "21", address: "HDFCBK", date: Date.now() - 86400000 * 10, body: "Rs.450.00 debited from a/c **1234 on 05-01-26 to SWIGGY. UPI-SWG001" },
    { _id: "22", address: "HDFCBK", date: Date.now() - 86400000 * 8, body: "Rs.520.00 debited from a/c **1234 on 07-01-26 to SWIGGY. UPI-SWG002" },
    { _id: "23", address: "ICICIB", date: Date.now() - 86400000 * 6, body: "INR 380.00 debited on 09-Jan-26. Info: ZOMATO*ORDER" },
    { _id: "24", address: "ICICIB", date: Date.now() - 86400000 * 4, body: "INR 425.00 debited on 11-Jan-26. Info: ZOMATO*ORDER" },
    { _id: "25", address: "HDFCBK", date: Date.now() - 86400000 * 2, body: "Rs.390.00 debited from a/c **1234 on 13-01-26 to SWIGGY. UPI-SWG003" },
];

export const smsService = {
    requestPermissions: async (): Promise<boolean> => {
        if (Platform.OS === 'android') {
            try {
                const granted = await PermissionsAndroid.request(
                    PermissionsAndroid.PERMISSIONS.READ_SMS,
                    {
                        title: "SMS Permission",
                        message: "This app needs access to your SMS to track expenses.",
                        buttonNeutral: "Ask Me Later",
                        buttonNegative: "Cancel",
                        buttonPositive: "OK"
                    }
                );
                return granted === PermissionsAndroid.RESULTS.GRANTED;
            } catch (err) {
                console.warn(err);
                return false;
            }
        }
        return false;
    },

    getAllSMS: async (): Promise<SmsMessage[]> => {
        if (Platform.OS !== 'android') return [];

        // Timeout wrapper to prevent infinite hanging
        const timeout = new Promise<SmsMessage[]>((resolve) => {
            setTimeout(() => {
                console.warn('SMS reading timed out after 10 seconds');
                resolve([]);
            }, 10000);
        });

        const fetchSMS = new Promise<SmsMessage[]>((resolve, reject) => {
            try {
                const filter = {
                    box: 'inbox',
                    maxCount: 200,
                };

                SmsAndroid.list(
                    JSON.stringify(filter),
                    (fail: any) => {
                        console.log('SMS reading failed:', fail);
                        resolve([]);
                    },
                    (count: number, smsList: string) => {
                        try {
                            console.log(`Found ${count} SMS messages`);
                            const arr = JSON.parse(smsList);
                            const messages: SmsMessage[] = arr.map((msg: any) => ({
                                _id: msg._id,
                                address: msg.address,
                                date: msg.date,
                                body: msg.body
                            }));
                            console.log(`Successfully parsed ${messages.length} messages`);
                            resolve(messages);
                        } catch (e) {
                            console.error("Failed to parse SMS list:", e);
                            resolve([]);
                        }
                    },
                );
            } catch (error) {
                console.error('Error calling SmsAndroid.list:', error);
                resolve([]);
            }
        });

        // Race between timeout and actual fetch
        const result = await Promise.race([fetchSMS, timeout]);
        
        // Fallback: If no real SMS found, use demo data for presentation
        if (result.length === 0) {
            console.log('No real SMS found, using DEMO data for presentation');
            return MOCK_SMS_FOR_DEMO;
        }
        
        return result;
    },

    parseSMS: (messages: SmsMessage[]): ParsedTransaction[] => {
        const transactions: ParsedTransaction[] = [];
        
        // Helper to check for keywords
        const isBankSMS = (address: string, body: string) => {
            const txt = body.toLowerCase();
            return (txt.includes('debited') || txt.includes('spent') || txt.includes('purchase') 
                    || txt.includes('sent') || txt.includes('paid')) 
                    && !txt.includes('otp');
        };

        messages.forEach((msg) => {
            // Processing
            if (!isBankSMS(msg.address, msg.body)) return;

            const body = msg.body;
            let amount = 0;
            let merchant = "Unknown";
            let date = new Date(Number(msg.date)).toISOString();

            // Handle mocked dates which might already be objects or string in mock data? 
            // In mock data above `date` is `Date.now()`.
            // If it's real SMS, it's timestamp number.
            if (isNaN(Number(msg.date))) {
                 // Try parsing if it's already a string? 
                 // Actually Mock data uses Date.now() which is number.
                 // So Number(msg.date) works.
            }

            // Parsing Logic (Same as before)
            // Format 1: "Sent Rs.10.00 ... To MERCHANT ... On DD/MM/YY"
            if (body.toLowerCase().startsWith("sent rs") || body.includes("Sent Rs")) {
                 const amountMatch = body.match(/(?:Rs\.?|INR)\s*([\d,]+(?:\.\d{2})?)/i);
                 if (amountMatch) {
                    amount = parseFloat(amountMatch[1].replace(/,/g, ""));
                 }

                 // Extract Merchant from "To X"
                 const toMatch = body.match(/To\s+([^\n\r]+)/i);
                 if (toMatch) {
                    let m = toMatch[1].trim();
                    m = m.split(/\s+On\s+\d/)[0]; 
                    merchant = m.trim();
                 }

                 // Extract Date from "On DD/MM/YY"
                 const dateMatch = body.match(/On\s+(\d{2}\/\d{2}\/\d{2})/i);
                 if (dateMatch) {
                    const [d, m, y] = dateMatch[1].split('/');
                    const fullYear = parseInt(y) < 100 ? `20${y}` : y;
                    try {
                        date = new Date(`${fullYear}-${m}-${d}`).toISOString();
                    } catch (e) { }
                 }
            } else {
                // Fallback
                const amountMatch = body.match(/(?:Rs\.?|INR)\s*([\d,]+(?:\.\d{2})?)/i);
                if (amountMatch) {
                    amount = parseFloat(amountMatch[1].replace(/,/g, ""));
                }
                if (body.includes("to ")) {
                    const parts = body.split("to ");
                    if (parts[1]) merchant = parts[1].split(/[.]| trans/)[0].trim();
                } else if (body.includes("at ")) {
                    const parts = body.split("at ");
                    if (parts[1]) merchant = parts[1].split(/[.]| on/)[0].trim();
                } else if (body.includes("credited to ")) {
                    const parts = body.split("credited to ");
                    if (parts[1]) merchant = parts[1].split(/[.]| Ref/)[0].trim();
                } else if (body.includes("Info: ")) {
                    const parts = body.split("Info: ");
                    if (parts[1]) merchant = parts[1].split(/[.]| Avl/)[0].trim();
                }
            }

            if ((/^\d+$/.test(merchant) || merchant.length < 3) && merchant !== "Unknown") {
                merchant = "UPI Transaction";
            }

            if (amount > 0) {
                transactions.push({
                    date: date,
                    amount: amount,
                    merchant_name: merchant,
                    category: "uncategorized",
                    description: body,
                    source: "sms"
                });
            }
        });

        return transactions;
    }
};
