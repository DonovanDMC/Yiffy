import APIError from "../util/APIError.ts";
import { YiffyErrorCodes } from "../util/Constants.ts";
import { type ErrorBody, request } from "../util/request.ts";

import type { CreatedShortURL, Options, ShortURL } from "../util/types.ts";

export default class Shortener {
    private options: Options;
    constructor(options: Options) {
        this.options = options;
    }

    /**
     * Shorten a url
     * @param url The URL to shorten
     * @param code The code to use for the short URL, random if not provided
     * @param credit The credit to use for the short URL, `Unknown` if not provided
     * @param editable If the short URL should be editable
     */
    async create(url: string, code?: string, credit?: string, editable?: boolean): Promise<CreatedShortURL> {
        const res = await request(this.options, "shortener", "POST", `/create${typeof editable === "boolean" ? `?editable=${String(editable)}` : ""}`, { url, code, credit });
        const body = await res.json() as ErrorBody | { data: CreatedShortURL; success: true };
        if (!body.success) {
            throw new APIError(res.status, res.statusText, "POST", "shortener", "/create", body.code, body.error);
        }
        return body.data;
    }

    /**
     * Delete a short url
     * @param code The code of the short URL to delete
     * @param managementCode The management code of the short URL to delete (you get this when creating the short url)
     */
    async delete(code: string, managementCode: string): Promise<void> {
        const res = await request(this.options, "shortener", "POST", `/delete`, { code, managementCode });
        if (res.status !== 204) {
            const body = await res.json() as ErrorBody;
            throw new APIError(res.status, res.statusText, "POST", "shortener", "/delete", body.code, body.error);
        }
    }

    /**
     * Edit a short url
     * @param code The code of the short URL to edit
     * @param managementCode The management code of the short URL to edit (you get this when creating the short url)
     * @param url The new URL to use for the short URL
     * @param credit The new credit to use for the short URL
     */
    async edit(code: string, managementCode: string, url?: string, credit?: string): Promise<ShortURL> {
        const res = await request(this.options, "shortener", "PATCH", `/${code}`, { managementCode, url, credit });
        const body = await res.json() as ErrorBody | { data: ShortURL; success: true };
        if (!body.success) {
            throw new APIError(res.status, res.statusText, "PATCH", "shortener", `/${code}`, body.code, body.error);
        }
        return body.data;
    }

    /**
     * Get a short url
     * @param code The code of the short URL to get
     */
    async get(code: string): Promise<ShortURL | null> {
        const res = await request(this.options, "shortener", "GET", `/${code}.json`);
        const body = await res.json() as ErrorBody | { data: ShortURL; success: true };
        if (!body.success) {
            if (body.code === YiffyErrorCodes.SHORTENER_NOT_FOUND) {
                return null;
            }
            throw new APIError(res.status, res.statusText, "GET", "shortener", `/${code}.json`, body.code, body.error);
        }
        return body.data;
    }
}
