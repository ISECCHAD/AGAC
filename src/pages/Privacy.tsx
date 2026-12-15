import { Link } from "react-router-dom";
import { useLocale } from "@/i18n/LocaleContext";
import { Notice, PageHeader } from "@/components/ui";
import { Seo } from "@/components/layout/Seo";
import { SITE } from "@/config/site";

type L = { fr: string; en: string };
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
    title: { fr: "Sans compte", en: "Without an account" },
    items: [
      { fr: "La plateforme n'utilise ni outil de mesure d'audience, ni publicité, ni traceur tiers.", en: "The platform uses no audience analytics, no advertising and no third-party trackers." },
      { fr: "Votre navigateur conserve votre langue préférée (clé « agac.lang »). Après une mise à jour du site, une indication technique temporaire évite de recharger la page en boucle.", en: "Your browser keeps your preferred language (key “agac.lang”). After a site update, a temporary technical marker prevents the page from reloading in a loop." },
      { fr: "Le formulaire de contact ouvre votre propre messagerie : le message n'est ni envoyé ni enregistré par la plateforme.", en: "The contact form opens your own email program: the message is neither sent nor stored by the platform." },
      { fr: "Comme tout site web, l'hébergeur peut enregistrer des journaux techniques (adresse IP, page demandée, date). Hébergeur et durée de conservation : à préciser.", en: "Like any website, the host may record technical logs (IP address, page requested, date). Host and retention period: to be specified." },
    ],
  },
  {
    id: "account",
    title: { fr: "Avec un compte", en: "With an account" },
    items: [
      { fr: "Compte : adresse e-mail et mot de passe, gérés par le service d'authentification Supabase. La plateforme ne voit jamais votre mot de passe. Un jeton de session est conservé dans votre navigateur tant que vous restez connecté·e.", en: "Account: email address and password, handled by the Supabase authentication service. The platform never sees your password. A session token is kept in your browser while you stay signed in." },
      { fr: "Profil : nom affiché, langue et, si vous les renseignez, pays, présentation, titre, organisation, expertises et langues parlées. Votre profil est privé par défaut ; il n'apparaît dans l'annuaire que si vous le rendez visible et l'acceptez explicitement.", en: "Profile: display name, language and, if you fill them in, country, bio, headline, organisation, expertise and languages spoken. Your profile is private by default; it appears in the directory only if you make it visible and explicitly agree." },
      { fr: "Formation : inscriptions aux parcours, modules terminés et résultats des quiz (réponses, score, date). Ces données ne sont visibles que de vous et des administrateur·rices.", en: "Learning: course enrolments, completed modules and quiz results (answers, score, date). Only you and administrators can see them." },
      { fr: "Certificats : le nom que vous saisissez pour le certificat, la formation et la date. Toute personne qui connaît le code d'un certificat peut vérifier ces trois informations et sa validité ; rien d'autre n'est affiché, et les certificats ne sont ni listés ni indexés par les moteurs de recherche.", en: "Certificates: the name you enter for the certificate, the course and the date. Anyone who knows a certificate's code can check these three items and whether it is valid; nothing else is shown, and certificates are neither listed nor indexed by search engines." },
      { fr: "Communautés : adhésions, messages publiés et signalements que vous faites. Les messages sont visibles des membres de la communauté ; les modérateurs peuvent masquer un message en indiquant un motif.", en: "Communities: memberships, posts you publish and reports you make. Posts are visible to members of the community; moderators can hide a post, giving a reason." },
      { fr: "Opportunités : les opportunités que vous enregistrez.", en: "Opportunities: the opportunities you save." },
    ],
  },
  {
    id: "assistant",
    title: { fr: "Assistant documentaire IA", en: "AI document assistant" },
    items: [
      { fr: "Lorsque vous posez une question, elle est envoyée avec des extraits de contenus publiés de la plateforme à Anthropic (modèle Claude), qui génère la réponse.", en: "When you ask a question, it is sent together with excerpts of published platform content to Anthropic (Claude model), which generates the answer." },
      { fr: "La plateforme n'enregistre ni la question ni la réponse : seulement la date, le modèle, le nombre de jetons et de sources, et le résultat (répondu, sans source, refusé, erreur), pour appliquer la limite quotidienne.", en: "The platform stores neither the question nor the answer: only the date, the model, token and source counts, and the outcome (answered, no sources, refused, error), to apply the daily limit." },
      { fr: "N'y saisissez pas d'informations personnelles ou confidentielles.", en: "Do not enter personal or confidential information." },
    ],
  },
  {
    id: "access",
    title: { fr: "Qui peut accéder à quoi", en: "Who can access what" },
    items: [
      { fr: "Les règles d'accès sont appliquées par la base de données elle-même (Row Level Security), pas seulement par l'interface.", en: "Access rules are enforced by the database itself (Row Level Security), not only by the interface." },
      { fr: "Les administrateurs de la plateforme peuvent consulter le journal d'audit (changements de rôles, publications, actions de modération).", en: "Platform administrators can read the audit log (role changes, publications, moderation actions)." },
      { fr: "Prestataires techniques : Supabase (base de données, authentification, fonctions serveur), Anthropic (assistant uniquement, seulement quand vous l'utilisez) et l'hébergeur du site. Localisation des données : à préciser.", en: "Technical providers: Supabase (database, authentication, server functions), Anthropic (assistant only, and only when you use it) and the site host. Data location: to be specified." },
    ],
  },
  {
    id: "deletion",
    title: { fr: "Suppression et conservation", en: "Deletion and retention" },
    items: [
      { fr: "Vous pouvez supprimer votre compte à tout moment depuis votre espace. Sont alors effacés immédiatement : compte, profil, inscriptions, progression, résultats des quiz et certificats, adhésions, messages, signalements, opportunités enregistrées et historique d'usage de l'assistant.", en: "You can delete your account at any time from your workspace. The following are then erased immediately: account, profile, enrolments, progress, quiz results and certificates, memberships, posts, reports, saved opportunities and assistant usage history." },
      { fr: "Sont conservées : les entrées du journal d'audit qui contiennent l'identifiant technique de votre compte (dont l'entrée qui enregistre la suppression), et les contenus éditoriaux que vous auriez rédigés ou validés en tant que membre de l'équipe, sans lien vers votre compte. Durée de conservation du journal : à préciser.", en: "Kept: audit log entries that contain your account's technical identifier (including the entry recording the deletion), and editorial content you wrote or validated as a team member, without a link to your account. Audit log retention period: to be specified." },
    ],
  },
];

export default function Privacy() {
  const { t, lang, to } = useLocale();
  const fr = lang === "fr";
  const title = fr ? "Confidentialité et données personnelles" : "Privacy and personal data";
  return (
    <>
      <Seo title={title} description={fr ? "Quelles données la plateforme AGAC Intelligence enregistre, pourquoi, et comment les supprimer." : "What data the AGAC Intelligence platform stores, why, and how to delete it."} />
      <PageHeader eyebrow="AGAC Intelligence" title={title}
        lead={fr ? "Ce que la plateforme enregistre réellement, qui peut y accéder et comment le supprimer." : "What the platform actually stores, who can access it and how to delete it."} />
      <div className="container py-12 md:py-16"><div className="max-w-measure space-y-10">
        <Notice tone="warning" title={fr ? "Document provisoire" : "Draft document"}>
          {fr
            ? "Cette page décrit le fonctionnement technique de la plateforme. Elle doit encore être validée juridiquement par ISEC CHAD, qui précisera le responsable du traitement, les bases légales, les durées de conservation, la localisation des données et les droits applicables."
            : "This page describes how the platform works technically. It has yet to be legally validated by ISEC CHAD, which will specify the data controller, legal bases, retention periods, data location and applicable rights."}
        </Notice>
        <nav aria-label={fr ? "Sommaire" : "Contents"}>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-small">
            {BLOCKS.map((b) => <li key={b.id}><a className="link" href={`#${b.id}`}>{t(b.title)}</a></li>)}
            <li><a className="link" href="#contact">{fr ? "Vos demandes" : "Your requests"}</a></li>
          </ul>
        </nav>
        {BLOCKS.map((b) => (
          <section key={b.id} id={b.id} aria-labelledby={`h-${b.id}`} className="scroll-mt-24 space-y-3">
            <h2 id={`h-${b.id}`} className="text-h3">{t(b.title)}</h2>
            <ul className="list-disc space-y-2 pl-5 text-ink-secondary">
              {b.items.map((i, n) => <li key={n}>{t(i)}</li>)}
            </ul>
          </section>
        ))}
        <section id="contact" aria-labelledby="h-contact" className="scroll-mt-24 space-y-3">
          <h2 id="h-contact" className="text-h3">{fr ? "Vos demandes" : "Your requests"}</h2>
          <p className="text-ink-secondary">
            {fr ? "Vous pouvez consulter, corriger ou supprimer vos données vous-même depuis " : "You can view, correct or delete your data yourself from "}
            <Link className="link" to={to("workspace")}>{fr ? "votre espace" : "your workspace"}</Link>
            {fr ? ". Pour toute autre demande : " : ". For any other request: "}
            <a className="link break-all" href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>.
          </p>
        </section>
      </div></div>
    </>
  );
}
