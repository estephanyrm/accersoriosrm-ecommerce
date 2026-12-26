import type { Metadata } from 'next';
import { ConsentSettings } from '@/components/analytics/MetaPixel';
import { LegalContact, LegalDocument } from '@/components/legal/LegalDocument';
import { STORE, STORE_LEGAL } from '@/config/store';
import { PIXEL_ID } from '@/lib/pixel';

export const metadata: Metadata = {
  title: 'Política de tratamiento de datos personales',
  description: `Cómo ${STORE.name} recolecta, usa y protege tus datos personales, conforme a la Ley 1581 de 2012.`,
};

export default function PrivacyPage() {
  return (
    <LegalDocument
      title="Política de tratamiento de datos personales"
      intro={`En ${STORE.name} cuidamos tu información. Esta política explica qué datos recolectamos, para qué los usamos y cómo puedes ejercer tus derechos, de acuerdo con la Ley 1581 de 2012 y el Decreto 1377 de 2013 (compilado en el Decreto 1074 de 2015).`}
    >
      <h2>1. Responsable del tratamiento</h2>
      <LegalContact />

      <h2>2. Datos que recolectamos</h2>
      <ul>
        <li>Datos de identificación y contacto: nombre, correo electrónico, número de celular y, si lo entregas, documento de identidad.</li>
        <li>Datos de entrega: departamento, ciudad, dirección y notas para el envío.</li>
        <li>Datos de tus compras: productos, valores, método de pago elegido, estado del pedido y comprobantes de pago que subas.</li>
        <li>Datos de tu cuenta, si te registras: correo y contraseña (guardada cifrada, nunca en texto plano).</li>
      </ul>
      <p>
        <strong>No almacenamos los datos de tus tarjetas.</strong> Los pagos en línea los procesa directamente la pasarela de
        pagos Wompi, bajo sus propias medidas de seguridad.
      </p>

      <h2>3. Para qué usamos tus datos</h2>
      <ul>
        <li>Procesar, despachar y hacer seguimiento a tus pedidos.</li>
        <li>Verificar pagos y comunicarte el estado de tu compra por correo o WhatsApp.</li>
        <li>Atender preguntas, cambios, garantías, peticiones, quejas y reclamos.</li>
        <li>Administrar tu cuenta y tu historial de compras.</li>
        <li>Cumplir obligaciones legales, contables y tributarias.</li>
        <li>
          Enviarte novedades, lanzamientos y promociones, <strong>solo si lo autorizas</strong> de forma expresa. Puedes retirar
          esa autorización cuando quieras.
        </li>
      </ul>

      <h2>4. Con quién compartimos tus datos</h2>
      <p>Solo con proveedores que necesitamos para prestarte el servicio, que actúan como encargados del tratamiento:</p>
      <ul>
        <li>Pasarela de pagos (Wompi), para procesar pagos en línea.</li>
        <li>Empresas transportadoras, para entregar tus pedidos.</li>
        <li>Proveedores de alojamiento web, base de datos y envío de correos.</li>
      </ul>
      <p>No vendemos ni cedemos tus datos a terceros para fines comerciales.</p>
      {PIXEL_ID && (
        <>
          <p>
            <strong>Medición de anuncios.</strong> Solo si lo aceptas, usamos el Pixel de Meta (Facebook e Instagram) para saber si
            nuestra publicidad funciona. Meta recibe, mediante cookies, las páginas y productos que ves, lo que agregas a la bolsa,
            el valor de tu pedido y datos técnicos como tu dirección IP y tu navegador, y puede tratarlos fuera de Colombia. No le
            enviamos tu nombre, correo, celular ni dirección. Si no aceptas, puedes comprar igual.
          </p>
          <ConsentSettings />
        </>
      )}

      <h2>5. Tus derechos</h2>
      <p>Como titular de los datos tienes derecho a:</p>
      <ul>
        <li>Conocer, actualizar y rectificar tus datos personales.</li>
        <li>Solicitar prueba de la autorización que nos diste.</li>
        <li>Ser informado sobre el uso que les damos.</li>
        <li>Revocar la autorización y pedir la supresión de tus datos, cuando no exista un deber legal de conservarlos.</li>
        <li>Acceder gratuitamente a tus datos.</li>
        <li>Presentar quejas ante la Superintendencia de Industria y Comercio (SIC).</li>
      </ul>

      <h2>6. Cómo ejercer tus derechos</h2>
      <p>
        Escríbenos a <strong>{STORE_LEGAL.email}</strong> indicando tu nombre, tu solicitud y un medio de respuesta.
      </p>
      <ul>
        <li>
          <strong>Consultas:</strong> respondemos en máximo 10 días hábiles; si no es posible, te avisamos el motivo y respondemos
          en máximo 5 días hábiles más.
        </li>
        <li>
          <strong>Reclamos</strong> (corrección, actualización, supresión o revocatoria): respondemos en máximo 15 días hábiles,
          prorrogables hasta por 8 días hábiles más, avisándote el motivo.
        </li>
      </ul>

      <h2>7. Seguridad y conservación</h2>
      <p>
        Aplicamos medidas técnicas y administrativas razonables para proteger tu información contra acceso no autorizado, pérdida
        o alteración. Conservamos los datos mientras sean necesarios para las finalidades descritas y para cumplir nuestras
        obligaciones legales.
      </p>

      <h2>8. Cambios a esta política</h2>
      <p>
        Si modificamos esta política publicaremos la nueva versión en esta página con su fecha de actualización. Los cambios
        importantes te los comunicaremos por los medios de contacto que nos diste.
      </p>
    </LegalDocument>
  );
}
