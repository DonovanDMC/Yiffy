import { SERVICES_URL, USER_AGENT } from "./Constants.ts";

export interface ServiceInfo {
    apikey_required: boolean;
    docs_url: string;
    name: string;
    url: string;
}

let services: Promise<Array<ServiceInfo>> | undefined;

/** The services yiff.rest lists, fetched once. A failed fetch is retried next time */
export async function getServices(): Promise<Array<ServiceInfo>> {
    return services ??= fetch(SERVICES_URL, { headers: { "User-Agent": USER_AGENT } })
        .then(async (res) => {
            if (!res.ok) {
                throw new Error(`Unexpected ${res.status} ${res.statusText} fetching ${SERVICES_URL}`);
            }
            return await res.json() as Array<ServiceInfo>;
        })
        .catch((err: unknown) => {
            services = undefined;
            throw err;
        });
}

/** A service from services.json by name */
export async function getService(name: string): Promise<ServiceInfo> {
    const service = (await getServices()).find(s => s.name === name);
    if (!service) {
        throw new Error(`${name} isn't listed in ${SERVICES_URL}`);
    }
    return service;
}
