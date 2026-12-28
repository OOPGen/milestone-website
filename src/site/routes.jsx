import React, { useEffect, useState } from 'react';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import About from './pages/About.jsx';
import Academics from './pages/Academics.jsx';
import Admissions from './pages/Admissions.jsx';
import StudentLife from './pages/StudentLife.jsx';
import Gallery from './pages/Gallery.jsx';
import Contact from './pages/Contact.jsx';
import { News, Article } from './pages/News.jsx';
import { Privacy, Terms, NotFound } from './pages/Simple.jsx';
import Calendar from './pages/Calendar.jsx';
import { SiteContent } from './content.js';
import { site } from '../siteConfig.js';

/* Every public page. Adding a line here creates the route, its prerendered HTML
   file, its metadata and its sitemap entry. */
export const routes = [
  { path: '/', title: `${site.name} | Junior school in Gweru, Zimbabwe`, description: 'A welcoming junior school in Gweru, Zimbabwe, nurturing children’s potential, developing confidence and building strong foundations for learning.', page: <Home /> },
  { path: '/about', title: 'Our School', description: 'The vision, mission, values and educational philosophy of Milestone Junior Level Up Academy in Gweru.', page: <About /> },
  { path: '/academics', title: 'Academics', description: 'How children learn at Milestone Junior Level Up Academy: three stages of growing up, our teaching approach and learning environment.', page: <Academics /> },
  { path: '/admissions', title: 'Admissions', description: 'How to enquire about a place at Milestone Junior Level Up Academy, what happens next, and answers to common questions from parents.', page: <Admissions /> },
  { path: '/student-life', title: 'Campus Life', description: 'Friendship, outdoor play and school uniform: everyday life for pupils at Milestone Junior Level Up Academy.', page: <StudentLife /> },
  { path: '/gallery', title: 'Gallery', description: 'Photographs of pupils, staff and playtime at Milestone Junior Level Up Academy.', page: <Gallery /> },
  { path: '/news', title: 'News & Stories', description: 'Announcements, notices, events and stories from Milestone Junior Level Up Academy.', page: <News /> },
  { path: '/calendar', title: 'School Calendar', description: 'Term dates, examinations, holidays and school events at Milestone Junior Level Up Academy.', page: <Calendar /> },
  { path: '/contact', title: 'Contact Us', description: 'Call, WhatsApp, email or send a message to Milestone Junior Level Up Academy in Gweru, Zimbabwe.', page: <Contact /> },
  { path: '/privacy', title: 'Privacy Policy', description: 'How Milestone Junior Level Up Academy uses information sent through this website.', page: <Privacy /> },
  { path: '/terms', title: 'Website Terms', description: 'Terms for using the Milestone Junior Level Up Academy website.', page: <Terms /> },
];
export const notFound = { path: '/404', title: 'Page not found', description: 'This page could not be found.', page: <NotFound />, hidden: true };

export const normalise = p => p.replace(/\.html$/, '').replace(/\/(index)?$/, '') || '/';
const articles = content => content.posts.map(post => (
  { path: `/news/${post.slug}`, title: post.title, description: post.summary, page: <Article post={post} />, type: 'article' }));
/** The fixed pages plus one for each story. */
export const allRoutes = content => [...routes, ...articles(content)];
export const findRoute = (p, content) => allRoutes(content).find(r => r.path === normalise(p)) || notFound;

/** `content` is what visitors may see. `loadStaff` fetches the editing tools,
    which are downloaded only by people who sign in or ask to. */
export function App({ path, content: first, loadStaff }) {
  const [content, setContent] = useState(first);
  const [tools, setTools] = useState(null); // edit buttons, while signed in
  const [Staff, setStaff] = useState(null);
  const [signedIn, setSignedIn] = useState(false);
  const [asked, setAsked] = useState(0);

  const openStaff = async () => {
    const mod = await loadStaff();
    setStaff(() => mod.default); setAsked(n => n + 1);
  };
  // This browser signed in before: check whether it still is. Not a secret, only a hint.
  useEffect(() => {
    try { if (localStorage.getItem('staff')) loadStaff().then(mod => setStaff(() => mod.default)); } catch { /* private browsing */ }
  }, []);

  const route = findRoute(path, content);
  return (
    <SiteContent value={{ content, tools, signedIn, openStaff }}>
      <Layout path={route.path}>{route.page}</Layout>
      {Staff && <Staff asked={asked} setContent={setContent} setTools={setTools} setSignedIn={setSignedIn} />}
    </SiteContent>
  );
}
