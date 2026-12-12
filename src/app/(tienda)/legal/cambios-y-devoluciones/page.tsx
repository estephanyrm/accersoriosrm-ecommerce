import type { Metadata } from 'next';
import { LegalContact, LegalDocument } from '@/components/legal/LegalDocument';
import { STORE } from '@/config/store';

export const metadata: Metadata = {
  title: 'Cambios, garantías y retracto',
  description: `Garantía legal, derecho de retracto y reversión del pago en ${STORE.name}, conforme a la Ley 1480 de 2011.`,
};

export default function ReturnsPage() {
  return (
    <LegalDocument
      title="Cambios, garantías y retracto"
      intro={`Queremos que ames tus piezas. Aquí te explicamos cómo funcionan la garantía, el derecho de retracto y la reversión del pago, según el Estatuto del Consumidor (Ley 1480 de 2011).`}
    >
      <h2>1. Garantía legal</h2>
      <p>
        Todos nuestros productos tienen la garantía legal que establece la Ley 1480 de 2011 sobre calidad, idoneidad y seguridad.
        Si tu pieza presenta un defecto de fabricación, te ofreceremos, en este orden, la reparación, el cambio por otra igual o
        similar, o la devolución del dinero cuando la ley lo indique.
      </p>
      <p>La garantía no cubre daños causados por:</p>
      <ul>
        <li>Uso indebido, golpes, tirones, caídas o presión excesiva.</li>
        <li>No seguir las recomendaciones de cuidado indicadas en cada producto.</li>
        <li>Reparaciones o modificaciones hechas por terceros.</li>
        <li>Pérdida o robo de la pieza.</li>
      </ul>

      <h2>2. Cómo solicitar la garantía</h2>
      <ul>
        <li>Escríbenos indicando tu número de pedido, lo que sucedió y fotos del producto.</li>
        <li>Te diremos cómo enviarnos la pieza para revisarla.</li>
        <li>
          Responderemos tu solicitud en un plazo máximo de 15 días hábiles. Si la garantía procede, los costos de transporte
          asociados corren por nuestra cuenta.
        </li>
      </ul>

      <h2>3. Derecho de retracto</h2>
      <p>
        Por ser una compra a distancia, puedes retractarte dentro de los <strong>5 días hábiles</strong> siguientes a la entrega
        del producto (artículo 47 de la Ley 1480 de 2011).
      </p>
      <ul>
        <li>El producto debe estar sin usar, en el mismo estado en que lo recibiste y con su empaque.</li>
        <li>Los costos de transporte para devolver el producto corren por tu cuenta.</li>
        <li>Te devolvemos el dinero pagado en un plazo máximo de 30 días calendario desde que ejerces el derecho.</li>
        <li>
          No aplica en los casos que la ley excluye, como bienes confeccionados según tus especificaciones o claramente
          personalizados.
        </li>
      </ul>

      <h2>4. Reversión del pago</h2>
      <p>
        Si pagaste con tarjeta de crédito, débito u otro medio electrónico, puedes solicitar la reversión del pago (artículo 51 de
        la Ley 1480 de 2011) dentro de los <strong>5 días hábiles</strong> siguientes a cuando conociste el problema, cuando:
      </p>
      <ul>
        <li>Fuiste objeto de fraude o la operación no fue solicitada por ti.</li>
        <li>No recibiste el producto.</li>
        <li>El producto no corresponde a lo que compraste o está defectuoso.</li>
      </ul>
      <p>
        Debes presentar la queja ante nosotros y, al mismo tiempo, pedir la reversión a la entidad emisora de tu medio de pago.
        Para devolver el producto, debe estar en las mismas condiciones en que lo recibiste.
      </p>

      <h2>5. Contacto</h2>
      <LegalContact />
    </LegalDocument>
  );
}
