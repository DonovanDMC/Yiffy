import { YiffyErrorCodes } from "./Constants.ts";

// the api can send codes we don't know
const codeName = (code: YiffyErrorCodes): string => Object.hasOwn(YiffyErrorCodes, code) ? YiffyErrorCodes[code] : "UNKNOWN";

export default class APIError extends Error {
    code?: YiffyErrorCodes;
    method: string;
    override name = "APIError";
    path: string;
    rawMessage?: string;
    service: "images" | "thumbs" | "shortener" | "imgen";
    statusCode: number;
    statusText: string;
    constructor(statusCode: number, statusText: string, method: string, service: APIError["service"], path: string, code?: YiffyErrorCodes, message?: string) {
        super(`Unexpected ${statusCode} ${statusText} on ${method} ${path}${code || message ? ": " : ""}${message ? `${message} ` : ""}${code ? `${message ? "" : `${codeName(code)} `}(${code})` : ""}`);
        this.code = code;
        this.method = method;
        this.service = service;
        this.path = path;
        this.rawMessage = message;
        this.statusCode = statusCode;
        this.statusText = statusText;
    }
}
