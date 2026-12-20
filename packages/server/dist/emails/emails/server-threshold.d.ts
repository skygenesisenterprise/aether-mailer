export type TemplateProps = {
    serverName: string;
    type: "CPU" | "Memory";
    value: string;
    threshold: string;
    message: string;
    date: string;
};
export declare const ServerThresholdEmail: ({ serverName, type, value, threshold, message, date, }: TemplateProps) => import("react/jsx-runtime").JSX.Element;
export default ServerThresholdEmail;
