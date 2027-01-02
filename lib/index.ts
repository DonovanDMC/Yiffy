import ImageGen from "./Modules/ImageGen.ts";
import Images from "./Modules/Images.ts";
import Shortener from "./Modules/Shortener.ts";
import Thumbs from "./Modules/Thumbs.ts";
import { USER_AGENT } from "./util/Constants.ts";

import type { Options } from "./util/types.ts";

export default class Yiffy {
    private _images?: Images;
    private _img?: ImageGen;
    private _shortener?: Shortener;
    private _thumbs?: Thumbs;
    options: Options;
    constructor(options: Partial<Options> = {}) {
        this.options = {
            userAgent: options.userAgent ?? USER_AGENT,
            apiKey: options.apiKey ?? "",
            baseURL: options.baseURL,
            imgBaseURL: options.imgBaseURL,
            shortenerBaseURL: options.shortenerBaseURL,
            thumbsBaseURL: options.thumbsBaseURL,
        };
    }

    get images(): Images {
        return this._images ??= new Images(this.options);
    }

    get img(): ImageGen {
        return this._img ??= new ImageGen(this.options);
    }

    get shortener(): Shortener {
        return this._shortener ??= new Shortener(this.options);
    }

    get thumbs(): Thumbs {
        return this._thumbs ??= new Thumbs(this.options);
    }
}

export { default as APIError } from "./util/APIError.ts";
export { default as ImageGen } from "./Modules/ImageGen.ts";
export { default as Images } from "./Modules/Images.ts";
export { default as Shortener } from "./Modules/Shortener.ts";
export { default as Thumbs, ThumbCanceledError, type ThumbCheck, type ThumbPromise } from "./Modules/Thumbs.ts";
export * from "./util/Constants.ts";
export { getServices, type ServiceInfo } from "./util/services.ts";
export type * from "./util/types.ts";
