export type TemplateProps = {
    userName: string;
    invoiceNumber: string;
    amountPaid: string;
    currency: string;
    date: string;
    hostedInvoiceUrl: string;
};
export declare const InvoiceNotificationEmail: ({ userName, invoiceNumber, amountPaid, currency, date, hostedInvoiceUrl, }: TemplateProps) => import("react/jsx-runtime").JSX.Element;
export default InvoiceNotificationEmail;
