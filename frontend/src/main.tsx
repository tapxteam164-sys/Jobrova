import "@fontsource-variable/public-sans";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "./index.css";
import Layout from "./components/Layout";
import AboutPage from "./pages/AboutPage";
import ListPage from "./pages/ListPage";
import JobPage from "./pages/JobPage";
import NotFound from "./pages/NotFound";
import SavedPage from "./pages/SavedPage";

// React Query keeps results in the visitor's memory, so going back to a page
// or repeating a search is instant and does not call the API again.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 2 * 60 * 1000, // fresh for 2 minutes
      gcTime: 10 * 60 * 1000, // kept in memory for 10 minutes
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <ListPage kind="local" /> },
      { path: "/remote", element: <ListPage kind="remote" /> },
      { path: "/saved", element: <SavedPage /> },
      { path: "/job/:id", element: <JobPage /> },
      { path: "/about", element: <AboutPage /> },
      { path: "*", element: <NotFound /> },
    ],
  },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>
);
