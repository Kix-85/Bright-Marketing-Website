import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";


import MainLayout from "@/layouts/MainLayout";
import ScrollToTop from "@/components/ScrollToTop/ScrollToTop";

const Home = lazy(() => import("@/pages/Home/Home"));
const About = lazy(() => import("@/pages/About/About"));
const Contact = lazy(() => import("@/pages/Contact/ContactUs"));
const Events = lazy(() => import("@/pages/Events/Events"));
const EventDetails = lazy(() => import("@/pages/Events/sub/event"));
const News = lazy(() => import("@/pages/News/News"));
const NewsArticle = lazy(() => import("@/pages/News/NewsArticle"));
const Projects = lazy(() => import("@/pages/Projects/Project"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const AdminLogin = lazy(() => import("@/pages/Admin/AdminLogin"));
const AdminDashboard = lazy(() => import("@/pages/Admin/AdminDashboard"));
export default function AppRoutes() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ScrollToTop />
      <Routes>
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/events" element={<Events />} />
          <Route path="/events/event-details" element={<EventDetails />} />
          <Route path="/news" element={<News />} />
          <Route path="/news/article/:slug" element={<NewsArticle />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
