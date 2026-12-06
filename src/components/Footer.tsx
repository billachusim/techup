import {
  Facebook,
  Linkedin,
  MessageCircle,
  Mail,
  ShoppingBag,
  Instagram,
  Youtube,
} from "lucide-react";
import { Link } from "@/lib/router-compat";
import { PUBLIC_CONTAINER } from "@/components/public/PublicLayout";

const socialClass =
  "flex h-10 w-10 items-center justify-center rounded-xl border border-border text-muted-foreground transition-colors hover:border-link hover:text-link";
const linkClass =
  "inline-flex min-h-8 items-center text-sm leading-relaxed text-muted-foreground transition-colors hover:text-link";
const headingClass =
  "mb-3 text-sm font-semibold tracking-tight text-foreground";

const Footer = () => {
  return (
    <footer className="border-t border-border bg-muted/20 py-14 sm:py-16">
      <div className={PUBLIC_CONTAINER}>
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-[1.15fr_1fr_1fr_1fr] lg:gap-12">
          {/* Brand */}
          <div>
            <h2 className="text-xl font-bold tracking-tight">Tech Faculty</h2>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Get trained, certified, and employed.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href="https://x.com/TechFacultyNG"
                target="_blank"
                rel="noopener noreferrer"
                className={socialClass}
                aria-label="X (Twitter)"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 4l11.733 16h4.267l-11.733 -16z" />
                  <path d="M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772" />
                </svg>
              </a>
              <a
                href="https://facebook.com/TechFacultyNG"
                target="_blank"
                rel="noopener noreferrer"
                className={socialClass}
                aria-label="Facebook"
              >
                <Facebook size={18} />
              </a>
              <a
                href="https://www.linkedin.com/company/techfaculty"
                target="_blank"
                rel="noopener noreferrer"
                className={socialClass}
                aria-label="LinkedIn"
              >
                <Linkedin size={18} />
              </a>
              <a
                href="https://www.instagram.com/techfacultyng/"
                target="_blank"
                rel="noopener noreferrer"
                className={socialClass}
                aria-label="Instagram"
              >
                <Instagram size={18} />
              </a>
              <a
                href="https://www.tiktok.com/@thetechfaculty"
                target="_blank"
                rel="noopener noreferrer"
                className={socialClass}
                aria-label="TikTok"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
                </svg>
              </a>
              <a
                href="https://www.youtube.com/@TheTechFaculty"
                target="_blank"
                rel="noopener noreferrer"
                className={socialClass}
                aria-label="YouTube"
              >
                <Youtube size={18} />
              </a>
            </div>
          </div>

          {/* Training */}
          <div>
            <h3 className={headingClass}>Training</h3>
            <nav
              className="flex flex-col items-start"
              aria-label="Training links"
            >
              <Link to="/departments" className={linkClass}>
                Departments
              </Link>
              <Link to="/locations" className={linkClass}>
                Campus Locations
              </Link>
              <Link to="/study-online-africa" className={linkClass}>
                Study Online from Africa
              </Link>
              <Link to="/hubs" className={linkClass}>
                Tech Hubs Directory
              </Link>
              <Link to="/talent" className={linkClass}>
                Talent Pool
              </Link>
              <Link to="/hire" className={linkClass}>
                Hire Talent (for companies)
              </Link>
              <Link to="/business" className={linkClass}>
                Register Your Business (free)
              </Link>
              <Link to="/#pricing" className={linkClass}>
                Pricing
              </Link>
              <Link to="/#get-started" className={linkClass}>
                Get Started
              </Link>
            </nav>
          </div>

          {/* Services */}
          <div>
            <h3 className={headingClass}>Services</h3>
            <nav
              className="flex flex-col items-start"
              aria-label="Service links"
            >
              <Link to="/services" className={linkClass}>
                Pay-per-Task Services
              </Link>
              <Link to="/side-hustles" className={linkClass}>
                Side Hustles
              </Link>
              <Link to="/business-partnerships" className={linkClass}>
                Business Partnerships
              </Link>
              <Link to="/school-collaborations" className={linkClass}>
                School Collaborations
              </Link>
              <Link to="/events" className={linkClass}>
                Events
              </Link>
              <Link to="/siwes" className={linkClass}>
                Internships
              </Link>
              <Link to="/siwes/courses" className={linkClass}>
                SIWES by Course
              </Link>
              <Link to="/virtual-siwes" className={linkClass}>
                Virtual SIWES (Online IT)
              </Link>
              <Link to="/siwes-success-kit" className={linkClass}>
                SIWES Success Kit
              </Link>
            </nav>
            <h3 className={`${headingClass} mt-6`}>Partners</h3>
            <nav
              className="flex flex-col items-start"
              aria-label="Partner links"
            >
              <Link to="/tinypeople" className={linkClass}>
                Tiny People AI
              </Link>
              <Link to="/lovable" className={linkClass}>
                Lovable
              </Link>
              <a href="https://claude.com/pricing" target="_blank" rel="noopener noreferrer" className={linkClass}>
                Claude (Anthropic)
              </a>
            </nav>
          </div>

          {/* Company */}
          <div>
            <h3 className={headingClass}>Company</h3>
            <nav
              className="flex flex-col items-start"
              aria-label="Company links"
            >
              <Link to="/about" className={linkClass}>
                About
              </Link>
              <Link to="/outcomes" className={linkClass}>
                Student Outcomes
              </Link>
              <Link to="/reports/nigeria-tech-salaries" className={linkClass}>
                Tech Salary Report
              </Link>
              <Link to="/blog" className={linkClass}>
                Blog
              </Link>
              <Link to="/build-in-public" className={linkClass}>
                Build in Public Guide
              </Link>
              <Link to="/careers" className={linkClass}>
                Careers
              </Link>
              <a href="/talent/leaderboard" className={linkClass}>
                Talent Leaderboard
              </a>
              <Link to="/products" className={linkClass}>
                Products
              </Link>
              <a href="/verify" className={linkClass}>
                Verify Certificate
              </a>
              <a href="/privacy" className={linkClass}>
                Privacy Policy
              </a>
              <a href="/terms" className={linkClass}>
                Terms of Use
              </a>
              <Link to="/tech-store" className={`${linkClass} gap-1.5`}>
                <ShoppingBag size={14} /> Tech Store
              </Link>
              <a
                href="mailto:thetechfaculty@gmail.com"
                className={`${linkClass} gap-1.5`}
              >
                <Mail size={14} /> Email Us
              </a>
              <a
                href="https://wa.me/2348068597140"
                target="_blank"
                rel="noopener noreferrer"
                className={`${linkClass} gap-1.5`}
              >
                <MessageCircle size={14} /> WhatsApp
              </a>
            </nav>
          </div>
        </div>

        <div className="mt-12 border-t border-border pt-6 text-center sm:text-left">
          <p className="text-sm text-muted-foreground">
            © Tech Faculty {new Date().getFullYear()}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
