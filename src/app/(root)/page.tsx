import { LOCALE_COOKIE } from "@/i18n/config";
import { BASE_PATH } from "@/lib/assets";

// Static hosts (such as GitHub Pages) don't run src/proxy.ts, so "/" redirects on the client
// using the saved locale cookie first, then browser language, defaulting to English.
const REDIRECT_SCRIPT = `try{var m=document.cookie.match(/(?:^|; )${LOCALE_COOKIE}=(ar|en)(?:;|$)/);var l=m?m[1]:(navigator.languages||[navigator.language||""]).some(function(x){return /^ar\\b/i.test(x)})?"ar":"en";location.replace(${JSON.stringify(BASE_PATH + "/")}+l+"/")}catch(e){location.replace(${JSON.stringify(BASE_PATH + "/en/")})}`;

export default function RootRedirectPage() {
  return <script dangerouslySetInnerHTML={{ __html: REDIRECT_SCRIPT }} />;
}
