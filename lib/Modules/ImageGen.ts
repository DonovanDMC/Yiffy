import ImageGenEndpoints from "../generated/imgen/endpoints.ts";
import APIError from "../util/APIError.ts";
import { type ErrorBody, request } from "../util/request.ts";

import type { ListEndpointsResponses } from "../generated/imgen/types.gen.ts";
import type { GeneratedImage, ImageGenEndpoint, ImageGenEndpointInfo, ImageGenOptions, Options } from "../util/types.ts";

/** Has a method per endpoint, like `img.changemymind({ text })` */
export default class ImageGen extends ImageGenEndpoints {
    private options: Options;
    constructor(options: Options) {
        super();
        this.options = options;
    }

    /**
     * Generate an image.
     * @param endpoint The endpoint to use, see `listEndpoints` for what each one takes
     * @param options The avatars, usernames and text to use, and anything else the endpoint takes, like `top_text`
     */
    async generate(endpoint: ImageGenEndpoint, options: ImageGenOptions = {}): Promise<GeneratedImage> {
        const res = await request(this.options, "imgen", "POST", `/api/${endpoint}`, options);
        if (!res.ok) {
            const body = await res.json().catch(() => null) as ErrorBody | null;
            throw new APIError(res.status, res.statusText, "POST", "imgen", `/api/${endpoint}`, body?.code, body?.error ?? body?.message);
        }
        return { data: Buffer.from(await res.arrayBuffer()), type: res.headers.get("Content-Type") ?? "application/octet-stream" };
    }

    /** Every endpoint, and the parameters each one takes */
    async listEndpoints(): Promise<Array<ImageGenEndpointInfo>> {
        const res = await request(this.options, "imgen", "GET", "/endpoints.json");
        if (!res.ok) {
            const body = await res.json().catch(() => null) as ErrorBody | null;
            throw new APIError(res.status, res.statusText, "GET", "imgen", "/endpoints.json", body?.code, body?.error ?? body?.message);
        }
        return (await res.json() as ListEndpointsResponses[200]).endpoints;
    }

    /** A random yo momma joke, the one endpoint that doesn't return an image */
    async yomomma(): Promise<string> {
        const { data } = await this.generate("yomomma");
        return (JSON.parse(data.toString()) as { text: string }).text;
    }
}
