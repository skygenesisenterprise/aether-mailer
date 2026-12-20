export declare const sendEmail: ({ email, subject, text, attachments, }: {
    email: string;
    subject: string;
    text: string;
    attachments?: {
        filename: string;
        content: Buffer;
    }[];
}) => Promise<boolean>;
export declare const sendVerificationEmail: ({ userName, email, verificationUrl, }: {
    userName: string;
    email: string;
    verificationUrl: string;
}) => Promise<void>;
export declare const renderInvitationEmail: ({ email, inviteLink, organizationName, }: {
    email: string;
    inviteLink: string;
    organizationName: string;
}) => Promise<string>;
export declare const sendInvitationEmail: ({ email, inviteLink, organizationName, }: {
    email: string;
    inviteLink: string;
    organizationName: string;
}) => Promise<void>;
