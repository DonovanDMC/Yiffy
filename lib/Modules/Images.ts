import APIError from "../util/APIError.ts";
import { CategoryList, YiffyErrorCodes } from "../util/Constants.ts";
import { type ErrorBody, request } from "../util/request.ts";

import type {
    GetCategoryResponses,
    GetImageResponses,
    GetImagesInBulkResponses,
    GetRandomImagesResponses,
    ListCategoriesResponses,
} from "../generated/images/types.gen.ts";
import type {
    ImageCategory,
    ImagesStructure,
    JSONResponse,
    Options,
    StringCategories,
} from "../util/types.ts";

type RequestImages = (path: string, amount?: number, sizeLimit?: string | number) => Promise<JSONResponse | Array<JSONResponse> | undefined>;

function CreateImagesWrapper(doRequest: RequestImages, props: Array<string> = []): ImagesStructure {
    // a function target so the proxy still allows bind/call/apply
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    return new Proxy(function () {}, {
        get(_target, key): unknown {
            if (typeof key !== "string") {
                throw new TypeError(`Expected key to be a string, got ${typeof key}`);
            }
            const k = [...props, key].join(".") as StringCategories;

            if (CategoryList.includes(k)) {
                return (amount?: number, sizeLimit?: string | number) => doRequest(`/${[...props, key].join("/")}`, amount, sizeLimit);
            }
            if (CategoryList.some(category => category.startsWith(k))) {
                return CreateImagesWrapper(doRequest, [...props, key]);
            }
            return undefined;
        },
    }) as unknown as ImagesStructure;
}

export default class Images {
    private options: Options;
    private wrapper: ImagesStructure;
    constructor(options: Options) {
        this.options = options;
        this.wrapper = CreateImagesWrapper(this.requestImages.bind(this));
    }

    get animals(): ImagesStructure["animals"] {
        return this.wrapper.animals;
    }

    get furry(): ImagesStructure["furry"] {
        return this.wrapper.furry;
    }

    private async requestImages(path: string, amount = 1, sizeLimit?: string | number): Promise<JSONResponse | Array<JSONResponse> | undefined> {
        const fullPath = `${path}?amount=${amount}&notes=disabled${sizeLimit ? `&sizeLimit=${sizeLimit}` : ""}`;
        const res = await request(this.options, "images", "GET", fullPath);
        const body = await res.json() as Omit<ErrorBody, "error"> & { error: string | { message: string }; success: false } | GetRandomImagesResponses[200] & { success: true };
        if (body.success) {
            return amount === 1 ? body.images[0] : body.images;
        }
        throw new APIError(res.status, res.statusText, "GET", "images", fullPath, body.code, typeof body.error === "string" ? body.error : body.error.message);
    }

    /**
     * Bulk fetch images. This requires both an api key, and special access from a developer. By default, a maximum of 100 images can be fetched per request.
     * @param map A map of category to the amount of images to fetch.
     */
    async getBulk(map: Partial<Record<StringCategories, number>>): Promise<Record<StringCategories, Array<JSONResponse>>> {
        const res = await request(this.options, "bulk", "POST", "", map);
        const body = await res.json() as ErrorBody | GetImagesInBulkResponses[200] & { success: true };
        if (body.success) {
            return body.data as Record<StringCategories, Array<JSONResponse>>;
        }
        throw new APIError(res.status, res.statusText, "POST", "images", "/bulk", body.code, body.error);
    }

    async getCategory(category: string): Promise<ImageCategory | null> {
        const res = await request(this.options, "images", "GET", `/categories/${category}`);
        const body = await res.json() as ErrorBody | GetCategoryResponses[200] & { success: true };
        if (body.success) {
            return body.data;
        }
        if (body.code === YiffyErrorCodes.NOT_FOUND) {
            return null;
        }
        throw new APIError(res.status, res.statusText, "GET", "images", `/categories/${category}`, body.code, body.error);
    }

    async getImage(id: string): Promise<JSONResponse & { category: string } | null> {
        const res = await request(this.options, "images", "GET", `/images/${id}`);
        const body = await res.json() as ErrorBody | GetImageResponses[200] & { success: true };
        if (body.success) {
            return body.data;
        }
        if (body.code === YiffyErrorCodes.NOT_FOUND) {
            return null;
        }
        throw new APIError(res.status, res.statusText, "GET", "images", `/images/${id}`, body.code, body.error);
    }

    async listCategories(): Promise<Array<ImageCategory>> {
        const res = await request(this.options, "images", "GET", "/categories");
        const body = await res.json() as ErrorBody | ListCategoriesResponses[200] & { success: true };
        if (body.success) {
            return body.data;
        }
        throw new APIError(res.status, res.statusText, "GET", "images", "/categories", body.code, body.error);
    }
}
