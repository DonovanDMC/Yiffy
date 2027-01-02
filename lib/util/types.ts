import type { CategoryList } from "./Constants.ts";
import type { ApiCategory, ApiImage } from "../generated/images/types.gen.ts";
import type { ShortUrl } from "../generated/shortener/types.gen.ts";
import type { CreateThumbnailData, GetThumbnailsResponses } from "../generated/thumbnails/types.gen.ts";

export type DebugFunction = (url: string, time: {
    end: number;
    start: number;
    time: number;
}) => void;
export interface Options {
    apiKey: string;
    /** Overrides the Images (and Bulk Images) url from services.json */
    baseURL?: string;
    /** Overrides the Shortener url from services.json */
    shortenerBaseURL?: string;
    /** Overrides the Thumbnails url from services.json */
    thumbsBaseURL?: string;
    userAgent: string;
}

/** An image from the images api */
export type JSONResponse = ApiImage;

export interface APIFunction {
    (amount?: 1, sizeLimit?: string | number): Promise<JSONResponse>;
    (amount: 2 | 3 | 4 | 5, sizeLimit?: string | number): Promise<Array<JSONResponse>>;
}

export type ImageCategory = ApiCategory;
/** @deprecated the same as ImageCategory now */
export type BasicImageCategory = ImageCategory;

export type ShortURL = ShortUrl;

export type ThumbType = CreateThumbnailData["path"]["type"];
/** The urls are null for types that haven't been generated */
export type Thumbnails = Omit<GetThumbnailsResponses[200], "success">;

export type StringCategories = typeof CategoryList[number];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type UnionToIntersection<U> = (U extends any ? (k: U) => void : never) extends ((k: infer I) => void) ? I : never;
type StringToNestedObject<S extends string, K> = S extends `${infer T}.${infer U}` ? { [Key in T]: StringToNestedObject<U, K> } : { [Key in S]: K };
export type ImagesStructure = UnionToIntersection<StringToNestedObject<StringCategories, APIFunction>>;
