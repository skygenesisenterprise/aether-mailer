export interface ProcessStream {
    stdin: NodeJS.WritableStream;
    stdout: NodeJS.ReadableStream;
    stderr: NodeJS.ReadableStream;
    exit: Promise<number>;
    close: () => void;
}
export declare const openProcessStream: (serverId: string | null, command: string) => Promise<ProcessStream>;
export declare const pipeBetweenServers: ({ source, target, onProgress, }: {
    source: {
        serverId: string | null;
        command: string;
    };
    target: {
        serverId: string | null;
        command: string;
    };
    onProgress?: (bytes: number) => void;
}) => Promise<number>;
