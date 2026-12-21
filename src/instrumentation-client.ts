const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
if (
  process.env.NODE_ENV === "production" &&
  dsn &&
  navigator.doNotTrack !== "1"
) {
  void import("@sentry/browser")
    .then(({ init }) => {
      init({
        dsn,
        maxBreadcrumbs: 0,
        integrations: (defaults) =>
          defaults.filter(({ name }) => name === "GlobalHandlers"),
        // Never forward raw messages, stack frames, request URLs or user context.
        beforeSend(event) {
          const type = event.exception?.values?.[0]?.type;
          if (!type) return null;
          const category = [
            "TypeError",
            "RangeError",
            "ReferenceError",
            "SyntaxError",
          ].includes(type)
            ? type
            : "Error";
          return {
            type: event.type,
            event_id: event.event_id,
            level: "error",
            message: category,
          };
        },
      });
    })
    .catch(() => {
      // Diagnostics must never interfere with offline startup.
    });
}
