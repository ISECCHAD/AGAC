// Minimal Deno globals for type-checking the Edge Function under Node (not used at runtime).
declare const Deno: {
  env: { get(name: string): string | undefined };
  serve(handler: (req: Request) => Response | Promise<Response>): void;
};
