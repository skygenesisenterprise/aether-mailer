export type TemplateProps = {
    userName: string;
    invoiceNumber: string;
    amountDue: string;
    currency: string;
    date: string;
    hostedInvoiceUrl: string;
};
export declare const PaymentFailedEmail: ({ userName, invoiceNumber, amountDue, currency, date, hostedInvoiceUrl, }: TemplateProps) => import("react/jsx-runtime").JSX.Element;
export default PaymentFailedEmail;
