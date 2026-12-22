import { BASE } from "@/lib/base";
import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import { Layout, RootRedirect } from "@/components/layout/Layout";
import { LEGACY_SLUGS, ROUTES, pathFor, type RouteKey } from "@/i18n/routes";
import { isLocale } from "@/i18n/locale";
import Home from "@/pages/Home";
import { PageLoading } from "@/pages/PageLoading";
import { AuthProvider } from "@/lib/auth";

// Secondary pages are code-split to keep the first load light on mobile networks.
const About = lazy(() => import("@/pages/About"));
const Intelligence = lazy(() => import("@/pages/Intelligence"));
const Innovation = lazy(() => import("@/pages/Innovation"));
const Opportunity = lazy(() => import("@/pages/Opportunity"));
const AdminOpportunities = lazy(() => import("@/pages/AdminOpportunities"));
const AdminProjects = lazy(() => import("@/pages/AdminProjects"));
const AdminResults = lazy(() => import("@/pages/AdminResults"));
const AdminAlumni = lazy(() => import("@/pages/AdminAlumni"));
const Assistant = lazy(() => import("@/pages/Assistant"));
const Partners = lazy(() => import("@/pages/Partners"));
const PartnerProfile = lazy(() => import("@/pages/PartnerProfile"));
const Archive = lazy(() => import("@/pages/Archive"));
const News = lazy(() => import("@/pages/News"));
const Contact = lazy(() => import("@/pages/Contact"));
const Account = lazy(() => import("@/pages/Account"));
const Explore = lazy(() => import("@/pages/Explore"));
const DesignSystem = lazy(() => import("@/pages/DesignSystem"));
const AdminPartners = lazy(() => import("@/pages/AdminPartners"));
const AdminUsers = lazy(() => import("@/pages/AdminUsers"));
const Article = lazy(() => import("@/pages/Article"));
const DataLab = lazy(() => import("@/pages/DataLab"));
const Publication = lazy(() => import("@/pages/Publication"));
const Formation = lazy(() => import("@/pages/Formation"));
const Course = lazy(() => import("@/pages/Course"));
const Certificate = lazy(() => import("@/pages/Certificate"));
const AdminCourses = lazy(() => import("@/pages/AdminCourses"));
const AdminNews = lazy(() => import("@/pages/AdminNews"));
const AdminLibrary = lazy(() => import("@/pages/AdminLibrary"));
const Connect = lazy(() => import("@/pages/Connect"));
const Community = lazy(() => import("@/pages/Community"));
const AdminCommunities = lazy(() => import("@/pages/AdminCommunities"));
const Workspace = lazy(() => import("@/pages/Workspace"));
const Privacy = lazy(() => import("@/pages/Privacy"));
const NotFound = lazy(() => import("@/pages/NotFound"));

/** Each route key is registered under both its FR and EN slug. */
const both = (key: keyof typeof ROUTES, el: JSX.Element, sub = "") => {
  const slugs = Array.from(new Set([ROUTES[key].fr, ROUTES[key].en]));
  return slugs.map((s) => <Route key={key + s + sub} path={s + sub} element={el} />);
};

/** A former slug: replace the URL with the current one, keeping the sub-path, query and hash. */
function LegacyRedirect({ to: key }: { to: RouteKey }) {
  const { lang, "*": sub } = useParams();
  const { search, hash } = useLocation();
  const l = isLocale(lang) ? lang : "fr";
  return <Navigate replace to={pathFor(key, l, sub || undefined) + search + hash} />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter basename={BASE || undefined}>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}

/** The route table, shared by the browser app and the build-time renderer (src/entry-server.tsx). */
export function AppRoutes() {
  return (
      <Suspense fallback={<PageLoading />}>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/:lang" element={<Layout />}>
            <Route index element={<Home />} />
            {both("about", <About />)}
            {both("intelligence", <Intelligence />)}
            {both("formation", <Formation />)}
            {both("formation", <Course />, "/:slug")}
            {both("certificates", <Certificate />)}
            {both("certificates", <Certificate />, "/:code")}
            {both("datalab", <DataLab />)}
            {both("datalab", <Publication />, "/:slug")}
            {both("connect", <Connect />)}
            {both("connect", <Community />, "/:slug")}
            {both("innovation", <Innovation />)}
            {both("innovation", <Opportunity />, "/:slug")}
            {both("assistant", <Assistant />)}
            {both("partners", <Partners />)}
            {both("partners", <PartnerProfile />, "/:slug")}
            {both("archive", <Archive />)}
            {both("news", <News />)}
            {both("news", <Article />, "/:slug")}
            {both("contact", <Contact />)}
            {both("privacy", <Privacy />)}
            {both("signin", <Account mode="signin" />)}
            {both("signup", <Account mode="signup" />)}
            {both("newPassword", <Account mode="newPassword" />)}
            {both("workspace", <Workspace />)}
            {both("adminUsers", <AdminUsers />)}
            {both("adminNews", <AdminNews />)}
            {both("adminLibrary", <AdminLibrary />)}
            {both("adminCourses", <AdminCourses />)}
            {both("adminCommunities", <AdminCommunities />)}
            {both("adminOpportunities", <AdminOpportunities />)}
            {both("adminProjects", <AdminProjects />)}
            {both("adminResults", <AdminResults />)}
            {both("adminAlumni", <AdminAlumni />)}
            {both("explore", <Explore />)}
            {both("design", <DesignSystem />)}
            {both("admin", <AdminPartners />)}
            {LEGACY_SLUGS.map(({ slug, key }) => <Route key={"legacy-" + slug} path={slug + "/*"} element={<LegacyRedirect to={key} />} />)}
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
  );
}
