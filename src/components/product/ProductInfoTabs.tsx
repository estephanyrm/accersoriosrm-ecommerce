import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

type Section = { id: string; title: string; content: React.ReactNode };

/** Pestañas desplegables: detalles, guía de medidas, cuidados y entregas (PRD §3.3) */
export const ProductInfoTabs = ({
  features,
  material,
  sizeGuide,
  careInstructions,
  deliveryInfo,
}: {
  features: string[];
  material: string | null;
  sizeGuide: string | null;
  careInstructions: string | null;
  deliveryInfo: string | null;
}) => {
  const sections: Section[] = [
    {
      id: 'detalles',
      title: 'Detalles de la pieza',
      content: (
        <div className="space-y-3">
          {material && (
            <p>
              <span className="font-medium text-foreground">Material:</span> {material}
            </p>
          )}
          {features.length > 0 && (
            <ul className="list-inside list-disc space-y-1">
              {features.map(f => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          )}
        </div>
      ),
    },
    ...(sizeGuide ? [{ id: 'medidas', title: 'Guía de medidas', content: <p>{sizeGuide}</p> }] : []),
    ...(careInstructions ? [{ id: 'cuidados', title: 'Cuidados', content: <p>{careInstructions}</p> }] : []),
    ...(deliveryInfo ? [{ id: 'entregas', title: 'Envíos y tiempos de entrega', content: <p>{deliveryInfo}</p> }] : []),
  ];

  return (
    <Accordion defaultValue={['detalles']} className="border-t">
      {sections.map(s => (
        <AccordionItem key={s.id} value={s.id} className="border-b">
          <AccordionTrigger className="py-4 text-sm font-medium tracking-wide uppercase hover:no-underline">
            {s.title}
          </AccordionTrigger>
          <AccordionContent className="pb-5 text-sm leading-relaxed text-muted-foreground">{s.content}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
};
