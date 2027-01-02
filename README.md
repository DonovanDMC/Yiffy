# Yiffy

The official API wrapper for [yiff.rest](https://yiff.rest), with typings for every endpoint. It has no dependencies.

* Every image is hand picked by [Donovan_DMC](https://donovan.is.gay). If one seems out of place, report it in [our Discord server](https://yiff.rest/support).
* Everything is served from our cdn, [yiff.media](https://yiff.media).
* [Status page](https://status.yiff.rest/)

## Installation

```bash
pnpm add yiffy
```

**This package is ESM only. [Your project should be too.](https://gist.github.com/sindresorhus/a39789f98801d908bbc7ff3ecc99d99c)**

It needs Node 20.19 or newer.

## Usage

Categories are methods, with slashes swapped for periods. The available categories are in [`CategoryList`](lib/util/Constants.ts), or at [v2.yiff.rest/categories](https://v2.yiff.rest/categories).

* https://v2.yiff.rest/animals/birb -> `images.animals.birb()`
* https://v2.yiff.rest/furry/hug -> `images.furry.hug()`
* https://v2.yiff.rest/furry/yiff/gay -> `images.furry.yiff.gay()`

```ts
import Yiffy from "yiffy";

const yiffy = new Yiffy({ userAgent: "MyBot/1.0.0 (https://example.com)" });

// one image
const image = await yiffy.images.furry.hug();
console.log(image.url, image.artists);

// up to 5 images, as an array, optionally with a size limit
const images = await yiffy.images.furry.hug(3, "5MB");
```

Failed requests throw an `APIError`, with the error's `code` from `YiffyErrorCodes`.

Each service's url, and whether it needs an api key, comes from [yiff.rest/services.json](https://yiff.rest/services.json), fetched once. Calling one that needs a key without one throws before anything is sent.

### Images

* `images.getCategory(category)` - a category's info, null if it doesn't exist
* `images.getImage(id)` - an image's info, null if it doesn't exist
* `images.listCategories()` - every category, with its name, whether it's sfw, and how many images it has
* `images.getBulk({ "furry.hug": 10 })` - many images at once (needs an api key, which also needs bulk access)

### ImageGen (needs an api key)

Every endpoint is a method, with its options typed from the parameters it takes.

```ts
const { data, type } = await yiffy.img.changemymind({ text: "yiff" });
const slap = await yiffy.img.slap({ avatars: [url1, url2] });
const meme = await yiffy.img.meme({ avatars: [url], top_text: "top", bottom_text: "bottom" });
```

* `img.<endpoint>(options)` - the generated file as a `Buffer`, and its content type
* `img.generate(endpoint, options?)` - the same, by name, for endpoints newer than this package
* `img.listEndpoints()` - every endpoint, and the parameters each one takes
* `img.yomomma()` - a random yo momma joke

### Shortener (needs an api key)

* `shortener.create(url, code?, credit?)` - for short urls made for someone else, use `Discord:<user id>` as the credit
* `shortener.get(code)` - null if it doesn't exist
* `shortener.edit(code, url?, credit?)` - only the short url's creator can edit it
* `shortener.delete(code)` - only the short url's creator can delete it

### Thumbs (needs an api key)

```ts
// png, jpg, gif or webp
const thumb = yiffy.thumbs.create(md5, "gif");
// stop waiting, rejecting with ThumbCanceledError, or resolving null with cancel(false)
thumb.cancel();
```

* `thumbs.get(md5OrID)` - the url of every type, null for types that haven't been generated
* `thumbs.check(md5OrCheckURL, type?)` - the state of a generation, failed generations throw an `APIError`

## Options

All are optional.

* `userAgent` - the user agent sent with requests
* `apiKey` - your api key, if you have one (ask on Discord if you want one)
* `baseURL` - overrides the images api's url from services.json, bulk requests go to its `/bulk`
* `imgBaseURL` - overrides the ImageGen api's url from services.json
* `shortenerBaseURL` - overrides the shortener's url from services.json
* `thumbsBaseURL` - overrides the thumbs api's url from services.json

## Debugging

Install [`debug`](https://npm.im/debug) and set `DEBUG=yiffy:*` to log every request.

## Development

The response types in `lib/generated` come from the api's OpenAPI specs at [yiff.rest/api](https://yiff.rest/api), and the ImageGen methods from [its endpoint list](https://imgen.yiff.rest/endpoints.json). Run `pnpm gen` to update them.
