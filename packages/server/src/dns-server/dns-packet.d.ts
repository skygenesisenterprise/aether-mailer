declare module "dns-packet" {
	export function decode(data:Buffer): {
		id:number;
		type:"query"|"response";
		questions:{name:string;type:string;class:string}[];
	};
}
