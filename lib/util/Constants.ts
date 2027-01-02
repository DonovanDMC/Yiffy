import { readFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")) as { version: string };

export const SERVICES_URL = "https://yiff.rest/services.json";
export const API_HEADERS = {
    artists: "X-Yiffy-Artist",
    source: "X-Yiffy-Source",
    width: "X-Yiffy-Image-Width",
    height: "X-Yiffy-Image-Height",
    url: "X-Yiffy-Image-URL",
    shortURL: "X-Yiffy-Short-URL",
    reportURL: "X-Yiffy-Report-URL",
    type: "X-Yiffy-Image-Type",
    name: "X-Yiffy-Image-Name",
    size: "X-Yiffy-Image-Size",
    ext: "X-Yiffy-Image-Extension",
};
export const USER_AGENT = `Yiffy/${pkg.version} (https://github.com/DonovanDMC/Yiffy)`;

export enum YiffyErrorCodes {
    INTERNAL_ERROR = 0,
    ACCESS_DENIED = 1,
    READONLY = 2,
    RATELIMIT_ROUTE = 1000,
    RATELIMIT_GLOBAL = 1001,
    IP_BLOCKED = 1002,
    /** @deprecated merged into READONLY */
    DOWN_FOR_MAINTENANCE = 1003,

    INVALID_API_KEY = 1010,
    INACTIVE_API_KEY = 1011,
    DISABLED_API_KEY = 1012,
    API_KEY_REQUIRED = 1013,
    /** @deprecated no longer used */
    ANONYMOUS_RESTRICTED = 1014,

    /** @deprecated no longer used */
    DISK_FULL = 1020,
    /** @deprecated no longer used */
    BLOCKED_USERAGENT = 1021,
    SERVICE_NO_ACCESS = 1022,
    /** @deprecated handled by the framework */
    UNKNOWN_ROUTE = 1024,
    /** @deprecated handled by the framework */
    METHOD_NOT_ALLOWED = 1025,
    NOT_FOUND = 1026,

    // legacy codes that are spread out
    /** @deprecated no longer used */
    IMAGES_INVALID_RESPONSE_TYPE = 1023,
    /** @deprecated replaced with NOT_FOUND */
    IMAGES_CATEGORY_NOT_FOUND = 1030,
    /** @deprecated replaced with IMAGES_NO_RESULTS */
    IMAGES_EMPTY_CATEGORY = 1031,
    /** @deprecated replaced with NOT_FOUND */
    IMAGES_NOT_FOUND = 1040,
    IMAGES_NO_RESULTS = 1041,
    IMAGES_AMOUNT_LT_ONE = 1051,
    IMAGES_AMOUNT_GT_FIVE = 1052,
    IMAGES_IMAGE_RESPONSE_DISABLED = 1053,
    IMAGES_BULK_INVALID_BODY = 1054,
    IMAGES_BULK_INVALID_CATEGORY = 1055,
    IMAGES_BULK_TOO_MANY_IMAGES = 1056,
    /** @deprecated no longer used */
    IMAGES_SFW_ONLY_API_KEY = 1057,

    THUMBS_GENERIC_ERROR = 1060,
    /** @deprecated replaced with API_KEY_REQUIRED */
    THUMBS_API_KEY_REQUIRED = 1061,
    THUMBS_INVALID_POST_ID = 1062,
    /** @deprecated merged into THUMBS_INVALID_POST_ID */
    THUMBS_INVALID_MD5 = 1063,
    THUMBS_INVALID_TYPE = 1064,
    THUMBS_TIMEOUT = 1065,
    /** @deprecated replaced with NOT_FOUND */
    THUMBS_CHECK_NOT_FOUND = 1066,
    THUMBS_ANIMATED_DISABLED = 1067,
    THUMBS_POST_DELETED = 1068,

    SHORTENER_CODE_TOO_LONG = 1070,
    SHORTENER_INVALID_CODE = 1071,
    SHORTENER_CODE_IN_USE = 1072,
    SHORTENER_INVALID_URL = 1073,
    SHORTENER_CREDIT_TOO_LONG = 1074,
    /** @deprecated replaced with NOT_FOUND */
    SHORTENER_NOT_FOUND = 1075,
    /** @deprecated management codes were removed */
    SHORTENER_MANAGEMENT_CODE_REQUIRED = 1076,
    /** @deprecated renamed to SHORTENER_EDIT_ACCESS_DENIED */
    SHORTENER_NO_MANAGEMENT_CODE = 1077,
    // after the alias, so it's the reverse mapping's name
    // eslint-disable-next-line @typescript-eslint/no-duplicate-enum-values
    SHORTENER_EDIT_ACCESS_DENIED = 1077,
    /** @deprecated management codes were removed */
    SHORTENER_MANAGEMENT_CODE_MISMATCH = 1078,
    /** @deprecated urls are no longer unique */
    SHORTENER_URL_IN_USE = 1079,
    SHORTENER_NO_CHANGES = 1080,
    SHORTENER_URL_TOO_LONG = 1081,
    SHORTENER_CREATOR_BANNED = 1082,

    IMAGEGEN_ENDPOINT_NOT_FOUND = 1090,
    IMAGEGEN_BAD_REQUEST = 1091,
    IMAGEGEN_GENERATION_ERROR = 1092,
    IMAGEGEN_ENDPOINT_DISABLED = 1093,
}

export const CategoryList = [
    "animals.birb",
    "animals.blep",
    "animals.dikdik",
    "furry.boop",
    "furry.bulge",
    "furry.butts",
    "furry.cuddle",
    "furry.flop",
    "furry.fursuit",
    "furry.hold",
    "furry.howl",
    "furry.hug",
    "furry.kiss",
    "furry.lick",
    "furry.propose",
    "furry.yiff.andromorph",
    "furry.yiff.gay",
    "furry.yiff.gynomorph",
    "furry.yiff.lesbian",
    "furry.yiff.straight",
] as const;
