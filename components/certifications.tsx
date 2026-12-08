"use client";

import { useLanguage } from "@/components/language-provider";
import { motion } from "framer-motion";
import { ExternalLink, FileText } from "lucide-react";

const easing = [0.16, 1, 0.3, 1];

const fadeUp = (delay = 0) => ({
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: easing, delay } },
});

export function Certifications() {
  const { language } = useLanguage();
  const ptBR = language === "pt-BR";

  return (
    <div className="mt-14">
      <motion.h3
        className="text-center text-xl font-bold mb-6"
        variants={fadeUp(0)}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true }}
      >
        {ptBR ? "Certificações" : "Certifications"}
      </motion.h3>

      <div className="mx-auto max-w-xl">
        <motion.div
          variants={fadeUp(0.05)}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
        >
          <div className="glow-card h-full flex flex-col sm:flex-row items-center gap-5 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-2xl shadow-md shadow-primary/5 p-6">
            <img
              src="/certificates/aws-ai-practitioner.png"
              alt="AWS Certified AI Practitioner badge"
              width={112}
              height={112}
              className="h-28 w-28 shrink-0"
            />
            <div className="min-w-0 space-y-2 text-center sm:text-left">
              <h4 className="font-bold leading-tight">AWS Certified AI Practitioner</h4>
              <p className="text-xs text-muted-foreground">
                AIF-C01 · {ptBR ? "Emitido em set/2026 · válido até set/2029" : "Issued Sep 2026 · valid until Sep 2029"}
              </p>
              <div className="flex flex-wrap justify-center sm:justify-start gap-3 pt-1 text-xs font-medium">
                <a
                  href="/certificates/aws-ai-practitioner.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-primary hover:underline"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {ptBR ? "Ver certificado" : "View certificate"}
                </a>
                <a
                  href="https://aws.amazon.com/verification"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-primary"
                  title="a7e605c83d61425a817f7fc0b32a98f2"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {ptBR ? "Verificar na AWS" : "Verify on AWS"}
                </a>
              </div>
              <p className="text-[10px] text-muted-foreground/80 break-all">
                {ptBR ? "Código de validação" : "Validation number"}: a7e605c83d61425a817f7fc0b32a98f2
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
