const nextConfig = {
   reactStrictMode: false,
   allowedDevOrigins: ["192.168.0.234"],
   // O unzipper 0.12 (override do exceljs, GHSA-2756-j7rr-9464) faz require do
   // SDK opcional da AWS, que o bundler não resolve: fica fora do bundle do
   // servidor.
   serverExternalPackages: ["unzipper"],
};

module.exports = nextConfig;
