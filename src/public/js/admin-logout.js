document.querySelectorAll("[data-admin-logout]").forEach((link) => {
  let pending = false;

  link.addEventListener("click", async (event) => {
    event.preventDefault();
    if (pending) return;
    if (!window.Swal) {
      window.alert("Logout confirmation could not load. Please refresh and try again.");
      return;
    }

    pending = true;
    try {
      const confirmation = await Swal.fire({
        title: "Log out?",
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Log out",
        focusCancel: true,
        background: "var(--surface)",
        color: "var(--text)",
      });
      if (!confirmation.isConfirmed) return;

      const response = await fetch(link.href, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (!response.ok || !(await response.json()).logout) {
        throw new Error("Logout failed");
      }

      await Swal.fire({
        title: "Logged out successfully",
        icon: "success",
        background: "var(--surface)",
        color: "var(--text)",
      });
      window.location.assign("/admin");
    } catch {
      await Swal.fire({
        title: "Could not log out",
        icon: "error",
        background: "var(--surface)",
        color: "var(--text)",
      });
    } finally {
      pending = false;
    }
  });
});
