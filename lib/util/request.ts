import { Debug } from "./Debug.ts";
import { getService } from "./services.ts";

import type { YiffyErrorCodes } from "./Constants.ts";
import type { Options } from "./types.ts";
import type { Error as GeneratedError } from "../generated/images/types.gen.ts";

// bulk is its own service in services.json, though it's on the images api
export type Service = "images" | "bulk" | "thumbs" | "shortener" | "imgen";

export type ErrorBody = Omit<GeneratedError, "code"> & { code: YiffyErrorCodes };

interface ServiceConfig {
    /** The name in services.json */
    name: string;
    override(options: Options): string | undefined;
}

const services: Record<Service, ServiceConfig> = {
    images: { name: "Images", override: options => options.baseURL },
    bulk: { name: "Bulk Images", override: options => options.baseURL && `${options.baseURL}/bulk` },
    thumbs: { name: "Thumbnails", override: options => options.thumbsBaseURL },
    shortener: { name: "Shortener", override: options => options.shortenerBaseURL },
    imgen: { name: "ImageGen", override: options => options.imgBaseURL },
};

/**
 * Make a request to a service. The base url is the one in the options, then the one in services.json.
 * @param path Added to the service's url, or used as is if it's a full url
 */
export async function request(options: Options, service: Service, method: string, path: string, body?: unknown): Promise<Response> {
    const config = services[service];
    const info = await getService(config.name);
    if (!options.apiKey && info.apikey_required) {
        throw new Error(`An API Key is required for the ${config.name} service`);
    }
    const url = URL.canParse(path) ? path : `${config.override(options) ?? info.url}${path}`;

    const headers: Record<string, string> = {
        "User-Agent": options.userAgent,
        "Authorization": options.apiKey,
    };
    if (body !== undefined) {
        headers["Content-Type"] = "application/json";
    }
    const start = performance.now();
    const res = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const { pathname, search } = new URL(url);
    Debug(`request:${service}`, `${method} ${pathname}${search} - ${res.status} ${res.statusText} ${Math.trunc(performance.now() - start)}ms`);
    return res;
}
