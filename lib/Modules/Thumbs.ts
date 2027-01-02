import APIError from "../util/APIError.ts";
import { type ErrorBody, request } from "../util/request.ts";

import type { CheckThumbnailResponses, CreateThumbnailResponses, GetThumbnailsResponses } from "../generated/thumbnails/types.gen.ts";
import type { Options, Thumbnails, ThumbType } from "../util/types.ts";

export class ThumbCanceledError extends Error {
    override message = "cancel() was called during thumbnail generation";
    override name = "ThumbCanceledError";
}

/** Resolves with null if canceled with `cancel(false)` */
export type ThumbPromise = Promise<string | null> & { cancel(error?: boolean): void };

export type ThumbCheck = { done: true; url: string } | { checkAt: number; checkURL: string; done: false; startedAt: number; time: number };

type CheckBody = ErrorBody & { status?: undefined } | CheckThumbnailResponses[keyof CheckThumbnailResponses];

export default class Thumbs {
    private _cancelable = new Map<string, (error: boolean) => void>();
    private options: Options;
    constructor(options: Options) {
        this.options = options;
    }

    // key stays the first check url, so cancel works across every check
    private async _checkUntilDone(key: string, url: string, time: number): Promise<string | null> {
        const canceled = await new Promise<boolean>((resolve, reject) => {
            const timeout = setTimeout(() => {
                this._cancelable.delete(key);
                resolve(false);
            }, time);
            this._cancelable.set(key, (error: boolean) => {
                clearTimeout(timeout);
                this._cancelable.delete(key);
                if (error) {
                    reject(new ThumbCanceledError());
                } else {
                    resolve(true);
                }
            });
        });
        if (canceled) {
            return null;
        }

        const check = await this.check(url);
        if (check.done) {
            return check.url;
        }
        return this._checkUntilDone(key, check.checkURL, check.time);
    }

    /**
     * Check an in-progress generation. Failed and timed out generations throw an APIError.
     * @param md5OrURL The MD5 or ID, or the check URL
     * @param type The type of the thumb to check, needed unless a check URL is given
     */
    async check(md5OrURL: string | number, type?: ThumbType): Promise<ThumbCheck> {
        const url = type ? `/check/${md5OrURL}/${type}` : String(md5OrURL);
        const res = await request(this.options, "thumbs", "GET", url);
        const body = await res.json() as CheckBody;
        switch (body.status) {
            case "done": {
                return { done: true, url: body.url };
            }

            case "processing": {
                return { done: false, checkAt: body.checkAt, checkURL: body.checkURL, startedAt: body.startedAt, time: body.time };
            }

            default: {
                throw new APIError(res.status, res.statusText, "GET", "thumbs", URL.canParse(url) ? new URL(url).pathname : url, body.code, body.error);
            }
        }
    }

    /**
     * Generate a new thumb. The returned promise has a `cancel` method, which stops waiting on generation.
     * @param md5OrID The MD5 or the ID of the image to generate a thumb for
     * @param type The type of thumb to generate
     */
    create(md5OrID: string | number, type: ThumbType): ThumbPromise {
        let key: string | undefined;
        const promise = (async (): Promise<string | null> => {
            const res = await request(this.options, "thumbs", "PUT", `/${md5OrID}/${type}`);
            if (res.status === 200) {
                const body = await res.json() as CreateThumbnailResponses[200];
                return body.url;
            }
            if (res.status === 202) {
                const body = await res.json() as CreateThumbnailResponses[202];
                key = body.checkURL;
                return this._checkUntilDone(key, body.checkURL, body.time);
            }
            const body = await res.json() as ErrorBody;
            throw new APIError(res.status, res.statusText, "PUT", "thumbs", `/${md5OrID}/${type}`, body.code, body.error);
        })() as ThumbPromise;
        return Object.defineProperty(promise, "cancel", {
            configurable: false,
            enumerable: false,
            writable: false,
            value: (error = true) => {
                if (key) {
                    this._cancelable.get(key)?.(error);
                }
            },
        });
    }

    /**
     * Get a thumb.
     * @param md5OrID The MD5 or the ID of the image to get the thumb for
     */
    async get(md5OrID: string | number): Promise<Thumbnails> {
        const res = await request(this.options, "thumbs", "GET", `/${md5OrID}`);
        const body = await res.json() as ErrorBody | GetThumbnailsResponses[200] & { success: true };
        if (!body.success) {
            throw new APIError(res.status, res.statusText, "GET", "thumbs", `/${md5OrID}`, body.code, body.error);
        }
        return { post_id: body.post_id, png: body.png, jpg: body.jpg, gif: body.gif, webp: body.webp };
    }
}
