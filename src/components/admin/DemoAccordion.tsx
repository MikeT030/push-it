import { useState, type ReactNode } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

type DemoAccordionProps = {
  value: string;
  title: string;
  description?: string;
  animationDelay?: string;
  /** Keep the sandbox mounted while collapsed so its in-memory demo data survives. */
  keepMounted?: boolean;
  children: ReactNode | ((open: boolean) => ReactNode);
};

const DemoAccordion = ({
  value,
  title,
  description,
  animationDelay,
  keepMounted = false,
  children,
}: DemoAccordionProps) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-6 animate-slide-up" style={animationDelay ? { animationDelay } : undefined}>
      <Accordion
        type="single"
        collapsible
        value={open ? value : ""}
        onValueChange={(next) => setOpen(next === value)}
      >
        <AccordionItem value={value} className="border-none">
          <AccordionTrigger className="hover:no-underline py-2">
            <div className="text-left">
              <h2 className="text-lg text-foreground font-semibold">{title}</h2>
              {description ? (
                <p className="text-sm text-muted-foreground mt-1">{description}</p>
              ) : null}
            </div>
          </AccordionTrigger>
          <AccordionContent forceMount={keepMounted ? true : undefined}>
            <div className={keepMounted && !open ? "hidden" : undefined}>
              {typeof children === "function" ? children(open) : children}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
};

export default DemoAccordion;
