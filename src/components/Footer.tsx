import { Facebook, Linkedin, MessageCircle, Mail, ShoppingBag, Instagram, Youtube } from "lucide-react";
import { Link } from "@/lib/router-compat";

const Footer = () => {
  return (
    <footer className="py-16 px-4 border-t border-border">
      <div className="container mx-auto max-w-5xl">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          {/* Brand */}
          <div className="md:col-span-1 space-y-3">
            <h3 className="text-xl font-bold">Tech Faculty</h3>
            <p className="text-sm text-muted-foreground">
              Get trained, certified, and employed.
            </p>
            <div className="flex gap-3 pt-2">
              <a href="https://x.com/TechFacultyNG" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-link transition-colors" aria-label="X (Twitter)">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 4l11.733 16h4.267l-11.733 -16z" />
                  <path d="M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772" />
                </svg>
              </a>
              <a href="https://facebook.com/TechFacultyNG" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-link transition-colors" aria-label="Facebook">
                <Facebook size={18} />
              </a>
              <a href="https://www.linkedin.com/company/techfaculty" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-link transition-colors" aria-label="LinkedIn">
                <Linkedin size={18} />
              </a>
              <a href="https://www.instagram.com/techfacultyng/" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-link transition-colors" aria-label="Instagram">
                <Instagram size={18} />
              </a>
              <a href="https://www.tiktok.com/@thetechfaculty" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-link transition-colors" aria-label="TikTok">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
                </svg>
              </a>
              <a href="https://www.youtube.com/@TheTechFaculty" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-link transition-colors" aria-label="YouTube">
                <Youtube size={18} />
              </a>
            </div>
          </div>

          {/* Training */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold">Training</h4>
            <nav className="flex flex-col gap-2 text-sm text-muted-foreground">
              <Link to="/departments" className="hover:text-link transition-colors">Departments</Link>
              <Link to="/locations" className="hover:text-link transition-colors">Campus Locations</Link>
              <Link to="/study-online-africa" className="hover:text-link transition-colors">Study Online from Africa</Link>
              <Link to="/hubs" className="hover:text-link transition-colors">Tech Hubs Directory</Link>
              <Link to="/talent" className="hover:text-link transition-colors">Talent Pool</Link>
              <Link to="/hire" className="hover:text-link transition-colors">Hire Talent (for companies)</Link>
              <Link to="/business" className="hover:text-link transition-colors">Register Your Business (free)</Link>
              <Link to="/#pricing" className="hover:text-link transition-colors">Pricing</Link>
              <Link to="/#get-started" className="hover:text-link transition-colors">Get Started</Link>

            </nav>
          </div>

          {/* Services */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold">Services</h4>
            <nav className="flex flex-col gap-2 text-sm text-muted-foreground">
              <Link to="/services" className="hover:text-link transition-colors">Pay-per-Task Services</Link>
              <Link to="/side-hustles" className="hover:text-link transition-colors">Side Hustles</Link>
              <Link to="/business-partnerships" className="hover:text-link transition-colors">Business Partnerships</Link>
              <Link to="/school-collaborations" className="hover:text-link transition-colors">School Collaborations</Link>
              <Link to="/events" className="hover:text-link transition-colors">Events</Link>
              <Link to="/siwes" className="hover:text-link transition-colors">Internships</Link>
              <Link to="/siwes/courses" className="hover:text-link transition-colors">SIWES by Course</Link>
              <Link to="/virtual-siwes" className="hover:text-link transition-colors">Virtual SIWES (Online IT)</Link>
              <Link to="/siwes-success-kit" className="hover:text-link transition-colors">SIWES Success Kit</Link>
              
            </nav>
            <h4 className="text-sm font-semibold pt-4">Partners</h4>
            <nav className="flex flex-col gap-2 text-sm text-muted-foreground">
              <Link to="/tinypeople" className="hover:text-link transition-colors">Tiny People AI</Link>
              <Link to="/lovable" className="hover:text-link transition-colors">Lovable</Link>
            </nav>
          </div>

          {/* Company */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold">Company</h4>
            <nav className="flex flex-col gap-2 text-sm text-muted-foreground">
              <Link to="/about" className="hover:text-link transition-colors">About</Link>
              <Link to="/outcomes" className="hover:text-link transition-colors">Student Outcomes</Link>
              <Link to="/reports/nigeria-tech-salaries" className="hover:text-link transition-colors">Tech Salary Report</Link>
              <Link to="/blog" className="hover:text-link transition-colors">Blog</Link>
              <Link to="/build-in-public" className="hover:text-link transition-colors">Build in Public Guide</Link>
              <Link to="/careers" className="hover:text-link transition-colors">Careers</Link>
              <a href="/talent/leaderboard" className="hover:text-link transition-colors">Talent Leaderboard</a>
              <Link to="/products" className="hover:text-link transition-colors">Products</Link>
              <a href="/verify" className="hover:text-link transition-colors">Verify Certificate</a>
              <Link to="/tech-store" className="hover:text-link transition-colors flex items-center gap-1">
                <ShoppingBag size={14} /> Tech Store
              </Link>
              <a href="mailto:thetechfaculty@gmail.com" className="hover:text-link transition-colors flex items-center gap-1">
                <Mail size={14} /> Email Us
              </a>
              <a href="https://wa.me/2348068597140" target="_blank" rel="noopener noreferrer" className="hover:text-link transition-colors flex items-center gap-1">
                <MessageCircle size={14} /> WhatsApp
              </a>
            </nav>
          </div>
        </div>

        <div className="border-t border-border pt-6 text-center">
          <p className="text-sm text-muted-foreground">
            © Tech Faculty {new Date().getFullYear()}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
