import { useAppStore } from "@renderer/store/app.store";
import { useEffect, useState } from "react";
import { Button, Result } from "antd";
import { motion } from "framer-motion";
import { Router } from "./router";
import { StyleWarmup } from "./StyleWarmup";
import { getSplashRemainingTime, hideSplash } from "./splash";
import { useAppSync } from "./useAppSync";
import { UndoBar } from "@renderer/shared/components/UndoBar/UndoBar";
import { useTranslation } from "@renderer/shared/hooks/useTranslation";

function App(): React.JSX.Element | null {
  const t = useTranslation();
  const load = useAppStore((s) => s.load);
  const hydrated = useAppStore((s) => s.hydrated);
  const loadError = useAppStore((s) => s.loadError);

  const [splashDone, setSplashDone] = useState(false);

  useAppSync();

  useEffect(() => {
    if (!hydrated && !loadError) {
      return;
    }

    const timer = setTimeout(
      () => {
        hideSplash();
        setSplashDone(true);
      },
      loadError ? 0 : getSplashRemainingTime(),
    );

    return () => clearTimeout(timer);
  }, [hydrated, loadError]);

  if (loadError && !hydrated) {
    return (
      <Result
        status="error"
        title={t("appLoadError")}
        subTitle={loadError}
        extra={
          <Button type="primary" onClick={() => void load()}>
            {t("retry")}
          </Button>
        }
      />
    );
  }

  if (!hydrated) {
    return null;
  }

  return (
    <>
      <div className="app-backdrop" />
      <StyleWarmup />
      <UndoBar />
      <motion.div
        className="app"
        initial={{ y: 12 }}
        animate={splashDone ? { y: 0 } : undefined}
        transition={{ duration: 0.45, ease: [0.25, 0.1, 0.25, 1] }}
      >
        <Router />
      </motion.div>
    </>
  );
}

export default App;
