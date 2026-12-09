"use client";

import { Check } from "lucide-react";
import { useAtelierState } from "@/hooks/useAtelierState";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Home } from "@/components/home/Home";
import { Marketplace } from "@/components/marketplace/Marketplace";
import { Detail } from "@/components/resource/Detail";
import { Collections } from "@/components/collection/Collections";
import { Creators } from "@/components/creator/Creators";
import { CreatorProfile } from "@/components/creator/CreatorProfile";
import { Playground } from "@/components/playground/Playground";
import { Submit } from "@/components/submit/Submit";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { NotFound } from "@/components/ui/NotFound";

export function Site({ route }: { route: string }) {
  const {
    all,
    saved,
    recent,
    toastMessage,
    setToastMessage,
    onSave,
    onPublish,
    onRecent,
  } = useAtelierState();
  const detail = route.startsWith("/resource/")
    ? all.find((x) => x.slug === route.split("/")[2])
    : null;
  let page: React.ReactNode;
  if (route === "/") page = <Home all={all} saved={saved} onSave={onSave} />;
  else if (["/explore", "/prompts", "/skills", "/workflows"].includes(route))
    page = (
      <Marketplace route={route} all={all} saved={saved} onSave={onSave} />
    );
  else if (route === "/collections")
    page = <Collections all={all} saved={saved} onSave={onSave} />;
  else if (route === "/creators") page = <Creators />;
  else if (route.startsWith("/creator/"))
    page = (
      <CreatorProfile
        slug={route.split("/")[2]}
        all={all}
        saved={saved}
        onSave={onSave}
      />
    );
  else if (route.startsWith("/resource/"))
    page = detail ? (
      <Detail
        resource={detail}
        all={all}
        saved={saved}
        onSave={onSave}
        toast={setToastMessage}
        onRecent={onRecent}
      />
    ) : (
      <NotFound />
    );
  else if (route === "/playground")
    page = <Playground all={all} toast={setToastMessage} />;
  else if (route === "/submit")
    page = <Submit onPublish={onPublish} toast={setToastMessage} />;
  else if (route.startsWith("/dashboard"))
    page = (
      <Dashboard
        route={route}
        all={all}
        saved={saved}
        recent={recent}
        onSave={onSave}
        toast={setToastMessage}
      />
    );
  else page = <NotFound />;
  return (
    <>
      <Header savedCount={saved.length} />
      <div className="page-enter">{page}</div>
      <Footer />
      {toastMessage && (
        <div className="toast" role="status">
          <Check size={16} />
          {toastMessage}
        </div>
      )}
    </>
  );
}
