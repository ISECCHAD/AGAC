import { Link } from "react-router-dom";
import { useLocale } from "@/i18n/LocaleContext";
import { Notice, PageHeader } from "@/components/ui";
import { Seo } from "@/components/layout/Seo";
import { SITE } from "@/config/site";

import type { L } from "@/i18n/locale";
type Block = { id: string; title: L; items: L[] };

/**
 * Factual description of what the platform actually stores, derived from the database
 * schema (supabase/migrations) and the front-end code. It is NOT a legal notice: the data
 * controller, legal bases, retention periods, hosting location and applicable rights must
 * be completed and validated by ISEC CHAD before launch (see docs/LAUNCH-CHECKLIST.md).
 * Keep it in step with the schema when tables change.
 */
const BLOCKS: Block[] = [
  {
    id: "visitors",
    title: { fr: "Sans compte", en: "Without an account", ar: "دون حساب" },
    items: [
      { fr: "L'infrastructure n'utilise ni outil de mesure d'audience, ni publicité, ni traceur tiers.", en: "The infrastructure uses no audience analytics, no advertising and no third-party trackers.", ar: "لا تستخدم البنية التحتية أي قياس للجمهور ولا إعلانات ولا أدوات تتبّع من أطراف ثالثة." },
      { fr: "Votre navigateur conserve votre langue préférée (clé « agac.lang »). Après une mise à jour du site, une indication technique temporaire évite de recharger la page en boucle.", en: "Your browser keeps your preferred language (key “agac.lang”). After a site update, a temporary technical marker prevents the page from reloading in a loop.", ar: "يحتفظ متصفحك بلغتك المفضلة (المفتاح «agac.lang»). بعد تحديث الموقع، يمنع مؤشر تقني مؤقت إعادة تحميل الصفحة في حلقة." },
      { fr: "Le formulaire de contact ouvre votre propre messagerie : le message n'est ni envoyé ni enregistré par l'infrastructure.", en: "The contact form opens your own email program: the message is neither sent nor stored by the infrastructure.", ar: "يفتح نموذج الاتصال برنامج البريد الخاص بك: لا ترسل البنية التحتية الرسالة ولا تحفظها." },
      { fr: "Comme tout site web, l'hébergeur peut enregistrer des journaux techniques (adresse IP, page demandée, date). Hébergeur et durée de conservation : à préciser.", en: "Like any website, the host may record technical logs (IP address, page requested, date). Host and retention period: to be specified.", ar: "كأي موقع، قد يسجّل المستضيف سجلات تقنية (عنوان IP، الصفحة المطلوبة، التاريخ). المستضيف ومدة الاحتفاظ: قيد التحديد." },
    ],
  },
  {
    id: "account",
    title: { fr: "Avec un compte", en: "With an account", ar: "مع حساب" },
    items: [
      { fr: "Compte : adresse e-mail et mot de passe, gérés par le service d'authentification Supabase. L'infrastructure ne voit jamais votre mot de passe. Un jeton de session est conservé dans votre navigateur tant que vous restez connecté·e.", en: "Account: email address and password, handled by the Supabase authentication service. The infrastructure never sees your password. A session token is kept in your browser while you stay signed in.", ar: "الحساب: البريد الإلكتروني وكلمة المرور، تديرهما خدمة المصادقة Supabase. لا ترى البنية التحتية كلمة مرورك أبدًا. يُحفظ رمز الجلسة في متصفحك ما دمت مسجّل الدخول." },
      { fr: "Profil : nom affiché, langue et, si vous les renseignez, pays, présentation, titre, organisation, expertises et langues parlées. Votre profil est privé par défaut ; il n'apparaît dans l'annuaire que si vous le rendez visible et l'acceptez explicitement.", en: "Profile: display name, language and, if you fill them in, country, bio, headline, organisation, expertise and languages spoken. Your profile is private by default; it appears in the directory only if you make it visible and explicitly agree.", ar: "الملف الشخصي: الاسم المعروض واللغة، وإن ملأتها: البلد والنبذة والعنوان المهني والمنظمة والخبرات واللغات المحكية. ملفك خاص افتراضيًا؛ ولا يظهر في الدليل إلا إذا جعلته مرئيًا ووافقت صراحة." },
      { fr: "Formation : inscriptions aux parcours, modules terminés et résultats des quiz (réponses, score, date). Ces données ne sont visibles que de vous et des administrateur·rices.", en: "Learning: course enrolments, completed modules and quiz results (answers, score, date). Only you and administrators can see them.", ar: "التعلّم: التسجيل في الدورات والوحدات المنجزة ونتائج الاختبارات (الإجابات، النتيجة، التاريخ). لا يراها إلا أنت والمسؤولون." },
      { fr: "Certificats : le nom que vous saisissez pour le certificat, la formation et la date. Toute personne qui connaît le code d'un certificat peut vérifier ces trois informations et sa validité ; rien d'autre n'est affiché, et les certificats ne sont ni listés ni indexés par les moteurs de recherche.", en: "Certificates: the name you enter for the certificate, the course and the date. Anyone who knows a certificate's code can check these three items and whether it is valid; nothing else is shown, and certificates are neither listed nor indexed by search engines.", ar: "الشهادات: الاسم الذي تدخله للشهادة والدورة والتاريخ. يمكن لكل من يعرف رمز الشهادة التحقق من هذه العناصر الثلاثة ومن صلاحيتها؛ ولا يُعرض شيء آخر، ولا تُدرج الشهادات ولا تفهرسها محركات البحث." },
      { fr: "Communautés : adhésions, messages publiés et signalements que vous faites. Les messages sont visibles des membres de la communauté ; les modérateurs peuvent masquer un message en indiquant un motif.", en: "Communities: memberships, posts you publish and reports you make. Posts are visible to members of the community; moderators can hide a post, giving a reason.", ar: "المجتمعات: العضويات والمنشورات التي تنشرها والبلاغات التي تقدّمها. المنشورات مرئية لأعضاء المجتمع؛ ويمكن للمشرفين إخفاء منشور مع ذكر السبب." },
      { fr: "Opportunités : les opportunités que vous enregistrez.", en: "Opportunities: the opportunities you save.", ar: "الفرص: الفرص التي تحفظها." },
    ],
  },
  {
    id: "assistant",
    title: { fr: "Assistant documentaire IA", en: "AI document assistant", ar: "مساعد الوثائق بالذكاء الاصطناعي" },
    items: [
      { fr: "Lorsque vous posez une question, elle est envoyée avec des extraits de contenus publiés de l'infrastructure à Anthropic (modèle Claude), qui génère la réponse.", en: "When you ask a question, it is sent together with excerpts of content published on the infrastructure to Anthropic (Claude model), which generates the answer.", ar: "حين تطرح سؤالًا، يُرسَل مع مقتطفات من المحتوى المنشور على البنية التحتية إلى Anthropic (نموذج Claude)، الذي يولّد الإجابة." },
      { fr: "L'infrastructure n'enregistre ni la question ni la réponse : seulement la date, le modèle, le nombre de jetons et de sources, et le résultat (répondu, sans source, refusé, erreur), pour appliquer la limite quotidienne.", en: "The infrastructure stores neither the question nor the answer: only the date, the model, token and source counts, and the outcome (answered, no sources, refused, error), to apply the daily limit.", ar: "لا تحفظ البنية التحتية السؤال ولا الإجابة: بل التاريخ والنموذج وعدد الرموز والمصادر والنتيجة (أُجيب، بلا مصادر، مرفوض، خطأ) فقط، لتطبيق الحد اليومي." },
      { fr: "N'y saisissez pas d'informations personnelles ou confidentielles.", en: "Do not enter personal or confidential information.", ar: "لا تُدخل معلومات شخصية أو سرية." },
    ],
  },
  {
    id: "access",
    title: { fr: "Qui peut accéder à quoi", en: "Who can access what", ar: "من يمكنه الوصول إلى ماذا" },
    items: [
      { fr: "Les règles d'accès sont appliquées par la base de données elle-même (Row Level Security), pas seulement par l'interface.", en: "Access rules are enforced by the database itself (Row Level Security), not only by the interface.", ar: "تفرض قاعدة البيانات نفسها قواعد الوصول (Row Level Security)، لا الواجهة وحدها." },
      { fr: "Les administrateurs de l'infrastructure peuvent consulter le journal d'audit (changements de rôles, publications, actions de modération).", en: "Infrastructure administrators can read the audit log (role changes, publications, moderation actions).", ar: "يمكن لمسؤولي البنية التحتية قراءة سجل التدقيق (تغييرات الأدوار، المنشورات، إجراءات الإشراف)." },
      { fr: "Prestataires techniques : Supabase (base de données, authentification, fonctions serveur), Anthropic (assistant uniquement, seulement quand vous l'utilisez) et l'hébergeur du site. Localisation des données : à préciser.", en: "Technical providers: Supabase (database, authentication, server functions), Anthropic (assistant only, and only when you use it) and the site host. Data location: to be specified.", ar: "مزوّدو الخدمات التقنية: Supabase (قاعدة البيانات، المصادقة، الوظائف الخادمية)، وAnthropic (للمساعد فقط، وفقط حين تستخدمه)، ومستضيف الموقع. موقع البيانات: قيد التحديد." },
    ],
  },
  {
    id: "deletion",
    title: { fr: "Suppression et conservation", en: "Deletion and retention", ar: "الحذف والاحتفاظ" },
    items: [
      { fr: "Vous pouvez supprimer votre compte à tout moment depuis votre espace. Sont alors effacés immédiatement : compte, profil, inscriptions, progression, résultats des quiz et certificats, adhésions, messages, signalements, opportunités enregistrées et historique d'usage de l'assistant.", en: "You can delete your account at any time from your workspace. The following are then erased immediately: account, profile, enrolments, progress, quiz results and certificates, memberships, posts, reports, saved opportunities and assistant usage history.", ar: "يمكنك حذف حسابك في أي وقت من مساحتك. يُمحى حينها فورًا: الحساب والملف الشخصي والتسجيلات والتقدّم ونتائج الاختبارات والشهادات والعضويات والمنشورات والبلاغات والفرص المحفوظة وسجل استخدام المساعد." },
      { fr: "Sont conservées : les entrées du journal d'audit qui contiennent l'identifiant technique de votre compte (dont l'entrée qui enregistre la suppression), et les contenus éditoriaux que vous auriez rédigés ou validés en tant que membre de l'équipe, sans lien vers votre compte. Durée de conservation du journal : à préciser.", en: "Kept: audit log entries that contain your account's technical identifier (including the entry recording the deletion), and editorial content you wrote or validated as a team member, without a link to your account. Audit log retention period: to be specified.", ar: "يُحتفظ بـ: مدخلات سجل التدقيق التي تحتوي على المعرّف التقني لحسابك (بما فيها المدخل الذي يسجّل الحذف)، والمحتوى التحريري الذي كتبته أو صادقت عليه بصفتك عضوًا في الفريق، دون ربطه بحسابك. مدة الاحتفاظ بسجل التدقيق: قيد التحديد." },
    ],
  },
];

export default function Privacy() {
  const { t, lang, to } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const title = ar ? "الخصوصية والبيانات الشخصية" : fr ? "Confidentialité et données personnelles" : "Privacy and personal data";
  return (
    <>
      <Seo title={title} description={ar ? "ما البيانات التي تحفظها بنية AGAC Intelligence التحتية، ولماذا، وكيف تحذفها." : fr ? "Quelles données l'infrastructure AGAC Intelligence enregistre, pourquoi, et comment les supprimer." : "What data the AGAC Intelligence infrastructure stores, why, and how to delete it."} />
      <PageHeader eyebrow="AGAC Intelligence" title={title}
        lead={ar ? "ما تحفظه البنية التحتية فعليًا، ومن يمكنه الوصول إليه، وكيف تحذفه." : fr ? "Ce que l'infrastructure enregistre réellement, qui peut y accéder et comment le supprimer." : "What the infrastructure actually stores, who can access it and how to delete it."} />
      <div className="container py-12 md:py-16"><div className="max-w-measure space-y-10">
        <Notice tone="warning" title={ar ? "وثيقة مسودة" : fr ? "Document provisoire" : "Draft document"}>
          {ar ? "تصف هذه الصفحة طريقة عمل البنية التحتية تقنيًا. لم تصادق عليها ISEC CHAD قانونيًا بعد، وستحدد المسؤول عن المعالجة والأسس القانونية ومدد الاحتفاظ وموقع البيانات والحقوق السارية." : fr
            ? "Cette page décrit le fonctionnement technique de l'infrastructure. Elle doit encore être validée juridiquement par ISEC CHAD, qui précisera le responsable du traitement, les bases légales, les durées de conservation, la localisation des données et les droits applicables."
            : "This page describes how the infrastructure works technically. It has yet to be legally validated by ISEC CHAD, which will specify the data controller, legal bases, retention periods, data location and applicable rights."}
        </Notice>
        <nav aria-label={ar ? "المحتويات" : fr ? "Sommaire" : "Contents"}>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-small">
            {BLOCKS.map((b) => <li key={b.id}><a className="link" href={`#${b.id}`}>{t(b.title)}</a></li>)}
            <li><a className="link" href="#contact">{ar ? "طلباتك" : fr ? "Vos demandes" : "Your requests"}</a></li>
          </ul>
        </nav>
        {BLOCKS.map((b) => (
          <section key={b.id} id={b.id} aria-labelledby={`h-${b.id}`} className="scroll-mt-24 space-y-3">
            <h2 id={`h-${b.id}`} className="text-h3">{t(b.title)}</h2>
            <ul className="list-disc space-y-2 ps-5 text-ink-secondary">
              {b.items.map((i, n) => <li key={n}>{t(i)}</li>)}
            </ul>
          </section>
        ))}
        <section id="contact" aria-labelledby="h-contact" className="scroll-mt-24 space-y-3">
          <h2 id="h-contact" className="text-h3">{ar ? "طلباتك" : fr ? "Vos demandes" : "Your requests"}</h2>
          <p className="text-ink-secondary">
            {ar ? "يمكنك الاطلاع على بياناتك أو تصحيحها أو حذفها بنفسك من " : fr ? "Vous pouvez consulter, corriger ou supprimer vos données vous-même depuis " : "You can view, correct or delete your data yourself from "}
            <Link className="link" to={to("workspace")}>{ar ? "مساحتك" : fr ? "votre espace" : "your workspace"}</Link>
            {ar ? ". لأي طلب آخر: " : fr ? ". Pour toute autre demande : " : ". For any other request: "}
            <a className="link break-all" href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>.
          </p>
        </section>
      </div></div>
    </>
  );
}
