"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function NavBar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        padding: "0 1.5rem",
        height: "64px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        transition: "background 0.4s ease, border-color 0.4s ease",
        background: scrolled ? "rgba(26, 5, 36, 0.9)" : "transparent",
        backdropFilter: scrolled ? "blur(20px)" : "none",
        WebkitBackdropFilter: scrolled ? "blur(20px)" : "none",
        borderBottom: scrolled ? "1px solid rgba(255, 0, 127, 0.15)" : "1px solid transparent",
      }}
    >
      {/* Logo */}
      <Link href="/" style={{ textDecoration: "none", display: "flex", alignItems: "baseline", gap: "6px" }}>
        <span style={{ fontFamily: "var(--font-swiss)", fontWeight: 700, fontSize: "1.1rem", color: "#fff", letterSpacing: "-0.02em" }}>
          AÇAÍ
        </span>
        <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.7rem", color: "#ff007f", letterSpacing: "0.12em" }}>
          TRUFADO
        </span>
      </Link>

      {/* Desktop links */}
      <div className="hidden md:flex" style={{ gap: "2rem", alignItems: "center" }}>
        {["Cardápio", "Sobre", "Contato"].map((item) => (
          <Link
            key={item}
            href={`#${item.toLowerCase()}`}
            style={{
              fontFamily: "var(--font-swiss)",
              fontSize: "0.85rem",
              fontWeight: 400,
              color: "rgba(230, 180, 255, 0.7)",
              textDecoration: "none",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              transition: "color 0.2s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "#ff007f")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "rgba(230, 180, 255, 0.7)")}
          >
            {item}
          </Link>
        ))}
        <Link
          href="/pedido"
          style={{
            fontFamily: "var(--font-swiss)",
            fontSize: "0.85rem",
            fontWeight: 700,
            color: "#fff",
            background: "#ff007f",
            padding: "8px 20px",
            borderRadius: "8px",
            textDecoration: "none",
            letterSpacing: "0.04em",
            transition: "box-shadow 0.2s, transform 0.15s",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.boxShadow = "0 0 20px rgba(255, 0, 127, 0.5)";
            e.currentTarget.style.transform = "scale(1.03)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.boxShadow = "none";
            e.currentTarget.style.transform = "scale(1)";
          }}
        >
          Fazer Pedido
        </Link>
      </div>

      {/* Mobile hamburger */}
      <button
        className="md:hidden"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Menu"
        style={{ background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", gap: "5px", padding: "4px" }}
      >
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            style={{
              display: "block",
              width: i === 1 ? "18px" : "24px",
              height: "1px",
              background: menuOpen ? "#ff007f" : "#fff",
              transition: "all 0.2s",
              marginLeft: i === 1 ? "6px" : "0",
            }}
          />
        ))}
      </button>

      {/* Mobile menu */}
      {menuOpen && (
        <div
          style={{
            position: "absolute",
            top: "64px",
            left: 0,
            right: 0,
            background: "rgba(26, 5, 36, 0.97)",
            backdropFilter: "blur(20px)",
            borderBottom: "1px solid rgba(255, 0, 127, 0.2)",
            padding: "1.5rem",
            display: "flex",
            flexDirection: "column",
            gap: "1.5rem",
          }}
        >
          {["Cardápio", "Sobre", "Contato"].map((item) => (
            <Link
              key={item}
              href={`#${item.toLowerCase()}`}
              onClick={() => setMenuOpen(false)}
              style={{
                fontFamily: "var(--font-swiss)",
                fontSize: "1rem",
                fontWeight: 500,
                color: "rgba(230, 180, 255, 0.85)",
                textDecoration: "none",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}
            >
              {item}
            </Link>
          ))}
          <Link
            href="/pedido"
            onClick={() => setMenuOpen(false)}
            style={{
              fontFamily: "var(--font-swiss)",
              fontSize: "1rem",
              fontWeight: 700,
              color: "#fff",
              background: "#ff007f",
              padding: "14px 20px",
              borderRadius: "10px",
              textDecoration: "none",
              textAlign: "center",
              letterSpacing: "0.06em",
              boxShadow: "0 0 24px rgba(255, 0, 127, 0.35)",
            }}
          >
            FAZER PEDIDO →
          </Link>
        </div>
      )}
    </nav>
  );
}
