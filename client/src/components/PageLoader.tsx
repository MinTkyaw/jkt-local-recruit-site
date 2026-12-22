import classes from "./PageLoader.module.css";

interface PageLoaderProps {
  size?: number;
  fullScreen?: boolean;
}

export default function PageLoader({ fullScreen = false }: PageLoaderProps) {
  return (
    <div
      className={classes.loader}
      style={fullScreen ? { minHeight: "100vh" } : undefined}
      role="status"
      aria-label="Loading"
    >
      <div className={classes.spinner}>
        <div className={classes.dot1} />
        <div className={classes.dot2} />
        <div className={classes.dot3} />
      </div>
    </div>
  );
}
