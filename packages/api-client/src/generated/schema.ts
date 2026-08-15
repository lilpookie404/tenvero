export interface paths {
    "/api/v1/health/live": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Confirm the API process is live */
        get: operations["HealthController_live"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/health/ready": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Check all required platform dependencies */
        get: operations["HealthController_ready"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/meta": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Return API build and runtime metadata */
        get: operations["MetadataController_metadata"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: never;
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    HealthController_live: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @enum {string} */
                        status: "ok";
                    };
                };
            };
        };
    };
    HealthController_ready: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description All dependencies are available */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        checks: {
                            database: {
                                latencyMs?: number;
                                message?: string;
                                /** @enum {string} */
                                status: "up" | "down";
                            };
                            malwareScanner: {
                                latencyMs?: number;
                                message?: string;
                                /** @enum {string} */
                                status: "up" | "down";
                            };
                            objectStorage: {
                                latencyMs?: number;
                                message?: string;
                                /** @enum {string} */
                                status: "up" | "down";
                            };
                            redis: {
                                latencyMs?: number;
                                message?: string;
                                /** @enum {string} */
                                status: "up" | "down";
                            };
                            smtp: {
                                latencyMs?: number;
                                message?: string;
                                /** @enum {string} */
                                status: "up" | "down";
                            };
                        };
                        /** @enum {string} */
                        status: "ready";
                    };
                };
            };
            /** @description One or more dependencies are unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": {
                        /** @enum {string} */
                        code: "DEPENDENCIES_UNAVAILABLE";
                        detail?: string;
                        errors?: {
                            [key: string]: string[];
                        };
                        instance?: string;
                        requestId: string;
                        /** @enum {integer} */
                        status: 503;
                        /** Format: date-time */
                        timestamp: string;
                        title: string;
                        type: string;
                    };
                };
            };
        };
    };
    MetadataController_metadata: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @enum {string} */
                        environment: "development" | "test" | "staging" | "production";
                        /** @example tenvero-api */
                        name: string;
                        node: string;
                        /** @enum {string} */
                        product: "Tenvero";
                        version: string;
                    };
                };
            };
        };
    };
}
