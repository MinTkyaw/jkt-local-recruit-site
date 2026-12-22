import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { ActionIcon, Box, Tooltip } from "@mantine/core";
import { IconChevronDown, IconChevronUp } from "@tabler/icons-react";

type ScrollState = "none" | "top" | "middle" | "bottom";

export default function ScrollNavButtons() {
  const { pathname } = useLocation();
  const [scrollState, setScrollState] = useState<ScrollState>("none");

  useEffect(() => {
    // Home page keeps its own section-aware floating scroll navigation.
    if (pathname === "/") {
      setScrollState("none");
      return;
    }

    const update = () => {
      const scrollY = window.scrollY;
      const windowHeight = window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;

      if (docHeight <= windowHeight + 80) {
        setDirectionNone();
        return;
      }

      if (scrollY + windowHeight >= docHeight - 60) {
        setScrollState("bottom");
      } else if (scrollY >= 100) {
        setScrollState("middle");
      } else {
        setScrollState("top");
      }
    };

    const setDirectionNone = () => setScrollState("none");

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);

    const observer = new MutationObserver(update);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      observer.disconnect();
    };
  }, [pathname]);

  if (scrollState === "none") return null;

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });
  const scrollToBottom = () =>
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" });

  return (
    <Box
      className="scroll-nav-container"
      style={{
        position: "fixed",
        right: 28,
        bottom: 36,
        zIndex: 90,
        display: "flex",
        flexDirection: "column",
        gap: 10,
        alignItems: "center",
      }}
    >
      {(scrollState === "middle" || scrollState === "bottom") && (
        <Tooltip label="Go to top" position="left" withArrow>
          <ActionIcon
            size={44}
            radius="xl"
            variant="default"
            onClick={scrollToTop}
            className="float-scroll-nav-btn"
            aria-label="Go to top"
          >
            <IconChevronUp size={24} stroke={2.5} />
          </ActionIcon>
        </Tooltip>
      )}

      {(scrollState === "top" || scrollState === "middle") && (
        <Tooltip label="Go to bottom" position="left" withArrow>
          <ActionIcon
            size={44}
            radius="xl"
            variant="default"
            onClick={scrollToBottom}
            className="float-scroll-nav-btn"
            aria-label="Go to bottom"
          >
            <IconChevronDown size={24} stroke={2.5} />
          </ActionIcon>
        </Tooltip>
      )}
    </Box>
  );
}
