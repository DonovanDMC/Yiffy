import assert from "node:assert/strict";
import { createServer, type IncomingMessage, type Server } from "node:http";
import { after, before, beforeEach, describe, it } from "node:test";

import Yiffy, { APIError, SERVICES_URL, ThumbCanceledError, USER_AGENT, YiffyErrorCodes, type ServiceInfo } from "../lib/index.ts";

// a Buffer body is sent as is, with type as its content type
interface Reply { body?: unknown; status: number; type?: string }
interface Seen { body: unknown; headers: IncomingMessage["headers"]; method: string; url: string }

let server: Server, url: string, seen: Array<Seen>, replies: Array<Reply>;

// services.json is served from here instead of yiff.rest, null makes it fail
// urls are paths on the test server, filled in once it's listening
let services: Array<Partial<ServiceInfo>> | null = [
    { name: "Images", url: "/images", apikey_required: false },
    { name: "Bulk Images", url: "/images/bulk-endpoint", apikey_required: true },
    { name: "Thumbnails", url: "/thumbs", apikey_required: true },
    { name: "Shortener", url: "/shortener", apikey_required: true },
    { name: "ImageGen", url: "/imgen", apikey_required: true },
];
const servicesFetched: Array<boolean> = [];
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init): Promise<Response> => {
    if (input === SERVICES_URL) {
        servicesFetched.push(services !== null);
        return services === null ? new Response(null, { status: 503 }) : Response.json(services.map(service => ({ ...service, url: `${url}${service.url}` })));
    }
    return realFetch(input, init);
};

before(async () => {
    server = createServer((req, res) => {
        let data = "";
        req.on("data", (chunk: Buffer) => data += chunk.toString());
        req.on("end", () => {
            seen.push({ body: data ? JSON.parse(data) : undefined, headers: req.headers, method: req.method!, url: req.url! });
            const { body, status, type } = replies.shift() ?? { status: 500, body: { success: false, code: 0, error: "no reply queued" } };
            if (body === undefined) {
                res.writeHead(status).end();
            } else if (Buffer.isBuffer(body)) {
                res.writeHead(status, { "Content-Type": type ?? "application/octet-stream" }).end(body);
            } else {
                res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));
            }
        });
    });
    await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    assert(address && typeof address === "object");
    url = `http://127.0.0.1:${address.port}`;
});
after(() => server.close());
beforeEach(() => {
    seen = [];
    replies = [];
});

const client = (apiKey = "key"): Yiffy => new Yiffy({ apiKey, baseURL: url, imgBaseURL: url, shortenerBaseURL: url, thumbsBaseURL: url });
const image = { artists: [], ext: "png", external: false, height: 1, id: "a", md5: "a", name: "a.png", reportURL: null, seen: 0, shortURL: null, size: 1, sources: [], type: "image/png", url: "https://yiff.media/a.png", viewable: true, width: 1 };
const thumbnails = { post_id: 1, png: "https://thumbs.yiff.media/a.png", jpg: null, gif: null, webp: null };

// first, since services.json is only fetched once
void describe("services.json", () => {
    void it("throws when services.json can't be fetched", async () => {
        const list = services;
        services = null;
        try {
            await assert.rejects(client().shortener.get("abc"), /Unexpected 503 .*fetching https:\/\/yiff\.rest\/services\.json/);
            assert.equal(seen.length, 0);
        } finally {
            services = list;
        }
    });

    void it("decides which services need an api key", async () => {
        await assert.rejects(client("").shortener.get("abc"), /API Key is required for the Shortener service/);
        await assert.rejects(client("").thumbs.get("abc"), /API Key is required for the Thumbnails service/);
        await assert.rejects(client("").images.getBulk({ "furry.hug": 1 }), /API Key is required for the Bulk Images service/);
        assert.equal(seen.length, 0);
        // the failed fetch is retried, then kept
        assert.deepEqual(servicesFetched, [false, true]);
    });
});

void describe("Yiffy", () => {
    void it("uses the urls from services.json", async () => {
        replies.push(
            { status: 200, body: { success: true, images: [image] } },
            { status: 200, body: { success: true, data: {} } },
            { status: 200, body: { success: true, ...thumbnails } },
            { status: 404, body: { success: false, code: YiffyErrorCodes.NOT_FOUND, error: "" } },
        );
        const yiffy = new Yiffy({ apiKey: "key" });
        await yiffy.images.furry.hug();
        await yiffy.images.getBulk({ "furry.hug": 1 });
        await yiffy.thumbs.get("abc");
        await yiffy.shortener.get("abc");
        assert.deepEqual(seen.map(s => s.url), ["/images/furry/hug?amount=1&notes=disabled", "/images/bulk-endpoint", "/thumbs/abc", "/shortener/abc.json"]);
    });

    void it("fills in default options", () => {
        const { options } = new Yiffy();
        assert.equal(options.baseURL, undefined);
        assert.equal(options.apiKey, "");
        assert.match(options.userAgent, /^Yiffy\/\d+\.\d+\.\d+ /);
        assert.equal(options.userAgent, USER_AGENT);
    });

    void it("turns categories into nested methods", async () => {
        replies.push({ status: 200, body: { success: true, images: [image] } }, { status: 200, body: { success: true, images: [image, image] } });
        const yiffy = client();
        assert.deepEqual(await yiffy.images.furry.yiff.gay(), image);
        assert.deepEqual(await yiffy.images.animals.birb(2, "5MB"), [image, image]);
        assert.deepEqual(seen.map(s => s.url), ["/furry/yiff/gay?amount=1&notes=disabled", "/animals/birb?amount=2&notes=disabled&sizeLimit=5MB"]);
        assert.equal(seen[0]?.headers.authorization, "key");
        assert.equal(Reflect.get(yiffy.images.furry, "nope"), undefined);
    });

    void it("throws an APIError with the code's name", async () => {
        replies.push({ status: 429, body: { success: false, code: YiffyErrorCodes.RATELIMIT_ROUTE, error: { message: "slow down" } } }, { status: 401, body: { success: false, code: YiffyErrorCodes.INVALID_API_KEY, error: "" } });
        const yiffy = client();
        await assert.rejects(yiffy.images.furry.hug(), (err: unknown) => err instanceof APIError && err.code === YiffyErrorCodes.RATELIMIT_ROUTE && err.message.endsWith(": slow down (1000)"));
        await assert.rejects(yiffy.images.furry.hug(), (err: unknown) => err instanceof APIError && err.message.endsWith(": INVALID_API_KEY (1010)"));
    });

    void it("doesn't need an api key for images", async () => {
        replies.push({ status: 200, body: { success: true, images: [image] } });
        assert.deepEqual(await client("").images.furry.hug(), image);
    });

    void it("returns null for unknown categories and images", async () => {
        replies.push({ status: 404, body: { success: false, code: YiffyErrorCodes.NOT_FOUND, error: "" } }, { status: 404, body: { success: false, code: YiffyErrorCodes.NOT_FOUND, error: "" } });
        const yiffy = client();
        assert.equal(await yiffy.images.getCategory("nope"), null);
        assert.equal(await yiffy.images.getImage("nope"), null);
        assert.deepEqual(seen.map(s => s.url), ["/categories/nope", "/images/nope"]);
    });

    void it("lists categories", async () => {
        const category = { name: "Furry > Hug", db: "furry.hug", sfw: true, count: 1 };
        replies.push({ status: 200, body: { success: true, data: [category] } }, { status: 200, body: { success: true, data: category } });
        const yiffy = client();
        assert.deepEqual(await yiffy.images.listCategories(), [category]);
        assert.deepEqual(await yiffy.images.getCategory("furry.hug"), category);
    });

    void it("sends bulk requests as json", async () => {
        replies.push({ status: 200, body: { success: true, data: { "furry.hug": [image] } } });
        assert.deepEqual(await client().images.getBulk({ "furry.hug": 1 }), { "furry.hug": [image] });
        const [req] = seen;
        assert(req);
        assert.equal(req.method, "POST");
        assert.equal(req.headers["content-type"], "application/json");
        assert.deepEqual(req.body, { "furry.hug": 1 });
    });
});

void describe("Shortener", () => {
    void it("creates, gets, edits and deletes", async () => {
        const short = { code: "abc", createdAt: "", credit: "", fullURL: "", modifiedAt: "", pos: 0, url: "https://furry.cool" };
        replies.push({ status: 200, body: short }, { status: 404, body: { success: false, code: YiffyErrorCodes.NOT_FOUND, error: "" } }, { status: 200, body: { ...short, url: "https://yiff.rest" } }, { status: 204 });
        const yiffy = client();
        assert.deepEqual(await yiffy.shortener.create("https://furry.cool", "abc"), short);
        assert.equal(await yiffy.shortener.get("nope"), null);
        assert.equal((await yiffy.shortener.edit("abc", "https://yiff.rest")).url, "https://yiff.rest");
        await yiffy.shortener.delete("abc");
        assert.deepEqual(seen.map(s => `${s.method} ${s.url}`), ["POST /create", "GET /nope.json", "PATCH /abc.json", "DELETE /abc.json"]);
    });

    void it("uses the message of shortener errors", async () => {
        replies.push({ status: 403, body: { success: false, code: YiffyErrorCodes.SHORTENER_EDIT_ACCESS_DENIED, message: "That short url cannot be edited by you." } });
        await assert.rejects(client().shortener.delete("abc"), (err: APIError) => err.code === YiffyErrorCodes.SHORTENER_EDIT_ACCESS_DENIED && err.message.includes("cannot be edited by you"));
    });
});

void describe("ImageGen", () => {
    void it("generates images", async () => {
        const png = Buffer.from([0x89, 0x50, 0x4E, 0x47]);
        replies.push({ status: 200, body: png, type: "image/png" });
        const image = await client().img.generate("meme", { avatars: ["https://yiff.media/a.png"], top_text: "hi" });
        assert.deepEqual(image, { data: png, type: "image/png" });
        assert.deepEqual(seen.map(s => [s.method, s.url, s.body]), [["POST", "/api/meme", { avatars: ["https://yiff.media/a.png"], top_text: "hi" }]]);
    });

    void it("has a method per endpoint", async () => {
        const png = Buffer.from([0x89, 0x50, 0x4E, 0x47]);
        replies.push({ status: 200, body: png, type: "image/png" }, { status: 200, body: png, type: "image/png" });
        const yiffy = client();
        assert.deepEqual(await yiffy.img.slap({ avatars: ["https://yiff.media/a.png", "https://yiff.media/b.png"] }), { data: png, type: "image/png" });
        await yiffy.img.meme({ avatars: ["https://yiff.media/a.png"], top_text: "hi" });
        assert.deepEqual(seen.map(s => [s.url, s.body]), [["/api/slap", { avatars: ["https://yiff.media/a.png", "https://yiff.media/b.png"] }], ["/api/meme", { avatars: ["https://yiff.media/a.png"], top_text: "hi" }]]);
        // only checked by tsc, the options are typed from the parameters each endpoint takes
        if (Math.random() > 1) {
            // @ts-expect-error slap needs two avatars
            await yiffy.img.slap({ avatars: ["https://yiff.media/a.png"] });
            // @ts-expect-error changemymind takes text
            await yiffy.img.changemymind({});
        }
    });

    void it("throws on errors", async () => {
        replies.push({ status: 403, body: { success: false, code: YiffyErrorCodes.IMAGEGEN_ENDPOINT_DISABLED, error: "This endpoint has been disabled." } });
        await assert.rejects(client().img.generate("magik"), (err: unknown) => err instanceof APIError && err.code === YiffyErrorCodes.IMAGEGEN_ENDPOINT_DISABLED && err.service === "imgen");
    });

    void it("lists endpoints and tells yo momma jokes", async () => {
        const endpoints = [{ name: "yomomma", parameters: [] }];
        replies.push({ status: 200, body: { endpoints } }, { status: 200, body: { text: "Yo momma so fat" } });
        const yiffy = client();
        assert.deepEqual(await yiffy.img.listEndpoints(), endpoints);
        assert.equal(await yiffy.img.yomomma(), "Yo momma so fat");
        assert.deepEqual(seen.map(s => `${s.method} ${s.url}`), ["GET /endpoints.json", "POST /api/yomomma"]);
    });
});

void describe("Thumbs", () => {
    const processing = (status: number, checkURL: string, time = 10): Reply => ({ status, body: { success: true, status: "processing", post_id: 1, checkAt: 0, checkURL, startedAt: 0, time } });
    // the cancel hook is only there once the PUT has come back
    const settle = async (count: number): Promise<void> => {
        const deadline = Date.now() + 2000;
        while (seen.length < count) {
            assert(Date.now() < deadline, `expected ${count} requests, got ${seen.length}`);
            await new Promise(resolve => setTimeout(resolve, 5));
        }
        await new Promise(resolve => setTimeout(resolve, 20));
    };

    void it("waits for generation to finish", async () => {
        replies.push(processing(202, `${url}/check/1/png`), processing(200, `${url}/check/2/png`), { status: 201, body: { success: true, status: "done", post_id: 1, url: "https://thumbs.yiff.media/a.png" } });
        assert.equal(await client().thumbs.create("abc", "png"), "https://thumbs.yiff.media/a.png");
        assert.deepEqual(seen.map(s => `${s.method} ${s.url}`), ["PUT /abc/png", "GET /check/1/png", "GET /check/2/png"]);
    });

    void it("throws when generation fails", async () => {
        replies.push(processing(202, `${url}/check/1/png`), { status: 500, body: { success: false, code: YiffyErrorCodes.THUMBS_TIMEOUT, error: "Generation timed out.", expiresAt: null } });
        await assert.rejects(client().thumbs.create("abc", "png"), (err: unknown) => err instanceof APIError && err.code === YiffyErrorCodes.THUMBS_TIMEOUT);
    });

    void it("checks with the id before the type", async () => {
        replies.push({ status: 201, body: { success: true, status: "done", post_id: 1, url: "https://thumbs.yiff.media/a.webp" } });
        assert.deepEqual(await client().thumbs.check(1, "webp"), { done: true, url: "https://thumbs.yiff.media/a.webp" });
        assert.equal(seen[0]!.url, "/check/1/webp");
    });

    void it("gets every type", async () => {
        replies.push({ status: 200, body: { success: true, ...thumbnails } });
        assert.deepEqual(await client().thumbs.get(1), thumbnails);
    });

    void it("can be canceled", async () => {
        const yiffy = client();
        replies.push(processing(202, `${url}/check/1/png`, 60_000));
        const quiet = yiffy.thumbs.create("abc", "png");
        await settle(1);
        quiet.cancel(false);
        assert.equal(await quiet, null);

        replies.push(processing(202, `${url}/check/2/png`, 60_000));
        const loud = yiffy.thumbs.create("abc", "png");
        await settle(2);
        loud.cancel();
        await assert.rejects(loud, ThumbCanceledError);
    });
});
