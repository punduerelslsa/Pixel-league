export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // 管理用APIへの中継
    if (url.pathname.startsWith("/admin/api/")) {
      const token = request.headers.get(
        "Cf-Access-Jwt-Assertion"
      );

      if (!token) {
        return new Response("Unauthorized", {
          status: 401
        });
      }

      const apiUrl = new URL(
        "https://pixel-league-api.punduerelslsa.workers.dev"
      );

      apiUrl.pathname = url.pathname.replace(
        /^\/admin\/api\//,
        "/api/admin/"
      );
      apiUrl.search = url.search;

      const headers = new Headers(request.headers);
      headers.delete("Cookie");
      headers.delete("Authorization");
      headers.delete("Host");

      headers.set("Cf-Access-Jwt-Assertion", token);

      const apiRequest = new Request(apiUrl, {
        method: request.method,
        headers,
        body: request.body,
        redirect: "manual"
      });

      return env.API.fetch(apiRequest);
    }

    // 通常のページは既存の静的ファイルを配信
    return env.ASSETS.fetch(request);
  }
};
