/** Display-only integration examples; never execute these strings in the browser. */
export type DeveloperDocLanguage = 'nextauth' | 'nodejs' | 'python' | 'php';

export function developerDocExample(language: DeveloperDocLanguage, locale: string): string {
  const en = locale === 'en';
  const t = (tr: string, english: string) => en ? english : tr;
  const examples: Record<DeveloperDocLanguage, string> = {
    nextauth: `// ${t('Örnek sunucu sağlayıcı ayarı; kullandığınız Auth.js sürümüyle doğrulayın.', 'Illustrative server provider configuration; verify against your Auth.js version.')}
// ${t('Kütüphanenin state doğrulamasını etkin ve sunucuda tutun.', 'Keep the library state verification enabled and server-side.')}
export const authOptions = {
  providers: [
    {
      id: "engelsizforum",
      name: "EngelsizForum",
      type: "oauth",
      authorization: {
        url: "https://engelsizforum.com/api/oauth/authorize",
        params: { scope: "read" },
      },
      token: "https://engelsizforum.com/api/oauth/token",
      userinfo: "https://engelsizforum.com/api/oauth/userinfo",
      clientId: process.env.ENGELSIZFORUM_CLIENT_ID,
      clientSecret: process.env.ENGELSIZFORUM_CLIENT_SECRET,
      profile(profile) {
        return {
          id: profile.sub,
          name: profile.name,
          email: profile.email,
          image: profile.picture,
        };
      },
    },
  ],
};`,
    nodejs: `// ${t('Yalnız sunucuda: callback state değerini oturumla doğruladıktan sonra.', 'Server only: after validating callback state against the session.')}
const response = await fetch("https://engelsizforum.com/api/oauth/token", {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({
    grant_type: "authorization_code",
    client_id: process.env.ENGELSIZFORUM_CLIENT_ID,
    client_secret: process.env.ENGELSIZFORUM_CLIENT_SECRET,
    code: authCodeFromVerifiedCallback,
    redirect_uri: registeredRedirectUri,
  }),
});
if (!response.ok) throw new Error("Token exchange failed");
const { access_token } = await response.json();`,
    python: `# ${t('Sunucuda erişim jetonuyla kullanıcı bilgisi alın.', 'Read user information with the access token on the server.')}
import requests

headers = {"Authorization": f"Bearer {access_token}"}
response = requests.get(
    "https://engelsizforum.com/api/oauth/userinfo",
    headers=headers,
    timeout=10,
)
response.raise_for_status()
userinfo = response.json()
print(f"${t('Hoş geldin', 'Welcome')}, {userinfo['name']}!")`,
    php: `// ${t('Sunucuda doğrulanmış callback ve kayıtlı dönüş adresi kullanın.', 'Use a server-verified callback and the registered redirect URI.')}
$ch = curl_init("https://engelsizforum.com/api/oauth/token");
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query([
    'grant_type'    => 'authorization_code',
    'client_id'     => getenv('ENGELSIZFORUM_CLIENT_ID'),
    'client_secret' => getenv('ENGELSIZFORUM_CLIENT_SECRET'),
    'code'          => $verifiedAuthorizationCode,
    'redirect_uri'  => $registeredRedirectUri,
]));
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_TIMEOUT, 10);
$body = curl_exec($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);
if ($body === false || $status !== 200) {
    throw new RuntimeException('Token exchange failed');
}
$result = json_decode($body, true);`,
  };
  return examples[language];
}
