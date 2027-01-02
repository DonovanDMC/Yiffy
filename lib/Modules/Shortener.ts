import APIError from "../util/APIError.ts";
import { YiffyErrorCodes } from "../util/Constants.ts";
import { type ErrorBody, request } from "../util/request.ts";

import type { CreateShortUrlResponses, EditShortUrlResponses, GetShortUrlResponses } from "../generated/shortener/types.gen.ts";
import type { Options, ShortURL } from "../util/types.ts";

// most shortener errors use message instead of error
async function shortenerError(res: Response, method: string, path: string): Promise<APIError> {
    const body = await res.json().catch(() => null) as ErrorBody | null;
    return new APIError(res.status, res.statusText, method, "shortener", path, body?.code, body?.error ?? body?.message);
}

export default class Shortener {
    private options: Options;
    constructor(options: Options) {
        this.options = options;
    }

    /**
     * Shorten a url
     * @param url The URL to shorten
     * @param code The code to use for the short URL, random if not provided
     * @param credit The credit to use for the short URL, the api key owner's name if not provided. Use `Discord:<user id>` when making one for someone else.
     */
    async create(url: string, code?: string, credit?: string): Promise<ShortURL> {
        const res = await request(this.options, "shortener", "POST", "/create", { url, code, credit });
        if (!res.ok) {
            throw await shortenerError(res, "POST", "/create");
        }
        return await res.json() as CreateShortUrlResponses[200];
    }

    /**
     * Delete a short url. Only its creator can delete it.
     * @param code The code of the short URL to delete
     */
    async delete(code: string): Promise<void> {
        const res = await request(this.options, "shortener", "DELETE", `/${code}.json`);
        if (!res.ok) {
            throw await shortenerError(res, "DELETE", `/${code}.json`);
        }
    }

    /**
     * Edit a short url. Only its creator can edit it.
     * @param code The code of the short URL to edit
     * @param url The new URL to use for the short URL
     * @param credit The new credit to use for the short URL
     */
    async edit(code: string, url?: string, credit?: string): Promise<ShortURL> {
        const res = await request(this.options, "shortener", "PATCH", `/${code}.json`, { url, credit });
        if (!res.ok) {
            throw await shortenerError(res, "PATCH", `/${code}.json`);
        }
        return await res.json() as EditShortUrlResponses[200];
    }

    /**
     * Get a short url
     * @param code The code of the short URL to get
     */
    async get(code: string): Promise<ShortURL | null> {
        const res = await request(this.options, "shortener", "GET", `/${code}.json`);
        const body = await res.json() as ErrorBody | GetShortUrlResponses[200] & { success: true };
        if (!body.success) {
            if (body.code === YiffyErrorCodes.NOT_FOUND) {
                return null;
            }
            throw new APIError(res.status, res.statusText, "GET", "shortener", `/${code}.json`, body.code, body.error ?? body.message);
        }
        return body.data;
    }
}
