import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalContact, LegalDocument } from '@/components/legal/LegalDocument';
import { STORE } from '@/config/store';

export const metadata: Metadata = {
  title: 'Términos y condiciones',
  description: `Condiciones de compra en la tienda en línea de ${STORE.name}: pedidos, pagos, envíos y garantías.`,
};

export default function TermsPage() {
  return (
    <LegalDocument
      title="Términos y condiciones"
      intro={`Estos términos regulan las compras en la tienda en línea de ${STORE.name}. Al hacer un pedido confirmas que los leíste y los aceptas. Se aplican de acuerdo con el Estatuto del Consumidor (Ley 1480 de 2011) y demás normas colombianas.`}
    >
      <h2>1. Quiénes somos</h2>
      <LegalContact />

      <h2>2. Productos</h2>
      <p>
        Nuestros accesorios son piezas hechas o terminadas a mano. Las fotos son de referencia: pueden existir pequeñas
        diferencias de color, tono o tamaño propias del proceso artesanal y de la pantalla de cada dispositivo. En cada producto
        indicamos sus materiales, medidas o tallas disponibles y sus cuidados.
      </p>

      <h2>3. Precios y disponibilidad</h2>
      <ul>
        <li>Los precios están en pesos colombianos (COP).</li>
        <li>El costo del envío depende de la ciudad de entrega y se muestra antes de confirmar el pedido.</li>
        <li>Un pedido queda sujeto a disponibilidad. Si un producto se agota después de tu compra, te contactaremos para cambiarlo o devolverte el dinero.</li>
        <li>Los cupones de descuento tienen condiciones propias (vigencia, monto mínimo, usos) y no son acumulables salvo que se indique.</li>
      </ul>

      <h2>4. Pedidos y pagos</h2>
      <ul>
        <li>Puedes pagar en línea a través de la pasarela Wompi, o por transferencia bancaria, Nequi o Daviplata.</li>
        <li>
          En los pagos por transferencia o billetera debes subir el comprobante desde la página de tu pedido. Lo verificamos
          antes de despachar.
        </li>
        <li>
          Reservamos los productos de un pedido sin pagar durante {STORE.unpaidOrderHours} horas; después el pedido se cancela
          automáticamente y los productos vuelven a estar disponibles.
        </li>
        <li>Te confirmamos el pedido y su pago por correo electrónico.</li>
      </ul>

      <h2>5. Envíos</h2>
      <p>Hacemos envíos a toda Colombia a través de empresas transportadoras. Tiempos de referencia, una vez confirmado el pago:</p>
      <p>{STORE.deliveryTimes}</p>
      <p>
        Estos tiempos pueden variar por causas ajenas a nosotros (clima, orden público, festivos o demoras de la transportadora).
        Cuando despachemos tu pedido te enviaremos la transportadora y el número de guía para hacerle seguimiento.
      </p>

      <h2>6. Cambios, garantías, retracto y reversión del pago</h2>
      <p>
        Tus derechos de garantía, retracto y reversión del pago se explican en nuestra{' '}
        <Link href="/legal/cambios-y-devoluciones">política de cambios, garantías y retracto</Link>.
      </p>

      <h2>7. Cuenta de usuario</h2>
      <p>
        Puedes comprar sin registrarte. Si creas una cuenta, eres responsable de mantener tu contraseña en reserva y de la
        actividad que se haga con ella. Avísanos si notas un uso no autorizado.
      </p>

      <h2>8. Datos personales</h2>
      <p>
        Tratamos tus datos según nuestra <Link href="/legal/privacidad">política de tratamiento de datos personales</Link>.
      </p>

      <h2>9. Propiedad intelectual</h2>
      <p>
        La marca {STORE.name}, el logo, las fotografías, los diseños y los textos de este sitio nos pertenecen o tenemos
        autorización para usarlos. No pueden copiarse ni usarse con fines comerciales sin nuestro permiso.
      </p>

      <h2>10. Peticiones, quejas y reclamos</h2>
      <p>
        Escríbenos por los medios de contacto indicados arriba y te responderemos en los términos de ley. También puedes acudir a
        la Superintendencia de Industria y Comercio (SIC).
      </p>

      <h2>11. Ley aplicable</h2>
      <p>Estos términos se rigen por las leyes de la República de Colombia.</p>
    </LegalDocument>
  );
}
