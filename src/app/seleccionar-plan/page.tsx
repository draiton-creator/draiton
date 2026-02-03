'use client';

import { useState, useContext } from 'react';
import Link from 'next/link';
import { Header } from '@/components/landing/header';
import { Footer } from '@/components/landing/footer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Check, User, Briefcase, Building, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { AuthContext } from '@/context/auth-context';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { createCheckoutSession } from '@/lib/stripe-extension';

// --- COMPONENTE ACTUALIZADO ---
// Ahora usa la extensión de Firebase para Stripe
const SubscriptionButton = ({
    planId,
    user,
    disabled,
    planType,
    billingCycle
}: {
    planId: string,
    user: any,
    disabled: boolean,
    planType: string,
    billingCycle: string
}) => {
    const [loading, setLoading] = useState(false);
    const { toast } = useToast();
    const router = useRouter();

    const handleCheckout = async () => {
        setLoading(true);

        if (!user) {
            // CORRECCIÓN: Construimos la URL limpia directamente (ej: pro_anual)
            // Esto encajará perfecto con el código de RegisterPage
            const cleanPlanParam = `${planType}_${billingCycle}`;
            console.log("Redirigiendo a registro con plan:", cleanPlanParam);
            router.push(`/register?plan=${cleanPlanParam}`);
            return;
        }

        // Si ya está logueado, iniciamos pago directo usando la extensión
        try {
            // URL de éxito y cancelación
            const successUrl = `${window.location.origin}/dashboard?payment_success=true`;
            const cancelUrl = `${window.location.origin}/register?canceled=true`;

            // Llamamos a la función que interactúa con la extensión de Firebase
            await createCheckoutSession(user.uid, planId, successUrl, cancelUrl);
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: error.message || 'No se pudo iniciar el proceso de pago.'
            });
            setLoading(false);
        }
    };

    return (
        <Button onClick={handleCheckout} disabled={loading || disabled} className="w-full">
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Elegir Plan'}
        </Button>
    )
}
// --- FIN COMPONENTE ---


const pricing = {
    mensual: {
        pro: 9.95,
        empresa: 58,
    },
    anual: {
        pro: 4.95,
        empresa: 29,
    }
};

const plans = (billingCycle: 'anual' | 'mensual') => [
    {
        name: 'Gratis',
        description: 'Ideal para empezar y probar la plataforma.',
        price: '0€',
        priceSuffix: '/mes',
        icon: <User className="h-8 w-8 text-primary" />,
        features: [
            'Panel de control',
            'Gestión básica de documentos y gastos',
            'CRM limitado',
            '1 Proyecto'
        ],
        plan: 'free',
        buttonText: 'Empezar con el Plan Gratis',
        buttonLink: '/register?plan=free',
        priceId: ''
    },
    {
        name: 'Autónomo (Pro)',
        description: 'Perfecto para profesionales que quieren crecer.',
        price: `${pricing[billingCycle].pro.toLocaleString('es-ES')}€`,
        priceSuffix: '/mes',
        icon: <Briefcase className="h-8 w-8 text-primary" />,
        features: [
            'Todo lo del plan Gratis',
            'Documentos, gastos y proyectos ilimitados',
            'Herramientas IA de Marketing y Web',
            'Automatizaciones'
        ],
        plan: 'pro', // Este string es importante
        buttonText: 'Elegir Plan Pro',
        priceId: billingCycle === 'anual' ? process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID_ANUAL : process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID_MENSUAL,
    },
    {
        name: 'Empresa',
        description: 'Para negocios que necesitan herramientas de colaboración.',
        price: `${pricing[billingCycle].empresa.toLocaleString('es-ES')}€`,
        priceSuffix: '/mes',
        icon: <Building className="h-8 w-8 text-primary" />,
        features: [
            'Todo lo del plan Pro',
            'Gestión de Empleados',
            'Generación de Nóminas',
            'Control Horario (Fichajes)'
        ],
        plan: 'empresa', // Este string es importante
        buttonText: 'Elegir Plan Empresa',
        priceId: billingCycle === 'anual' ? process.env.NEXT_PUBLIC_STRIPE_EMPRESA_PRICE_ID_ANUAL : process.env.NEXT_PUBLIC_STRIPE_EMPRESA_PRICE_ID_MENSUAL,
    },
    {
        name: 'Gestorías',
        description: 'Una solución a medida para gestorías y asesorías.',
        price: 'Personalizado',
        priceSuffix: '',
        icon: <Briefcase className="h-8 w-8 text-primary" />,
        features: [
            'Todo lo del plan Empresa',
            'Gestión multi-cliente',
            'Panel de control para gestor',
            'Marca blanca y soporte dedicado'
        ],
        plan: 'gestoria',
        buttonText: 'Contactar',
        buttonLink: 'mailto:info@draiton.es?subject=Plan%20Gestor%C3%ADa',
        priceId: ''
    }
];

export default function SeleccionarPlanPage() {
  const [billingCycle, setBillingCycle] = useState<'anual' | 'mensual'>('anual');
  const { user } = useContext(AuthContext);

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />
      <main className="flex-1 px-4 sm:px-6 lg:px-8 py-12 md:py-20">
        <div className="mx-auto mb-12 max-w-2xl text-center">
            <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl">Elige tu Plan para Empezar</h1>
            <p className="mt-4 text-muted-foreground">
            Selecciona el plan que mejor se adapte a tus necesidades. Puedes cambiarlo más adelante.
            </p>
        </div>

        <div className="flex justify-center items-center gap-4 mb-10">
            <Label htmlFor="billing-cycle" className={billingCycle === 'mensual' ? 'text-primary font-semibold' : 'text-muted-foreground'}>
              Pago Mensual
            </Label>
            <Switch
              id="billing-cycle"
              checked={billingCycle === 'anual'}
              onCheckedChange={(checked) => setBillingCycle(checked ? 'anual' : 'mensual')}
            />
            <Label htmlFor="billing-cycle" className={billingCycle === 'anual' ? 'text-primary font-semibold' : 'text-muted-foreground'}>
              Pago Anual
              <Badge variant="secondary" className="ml-2 bg-green-100 text-green-800">Oferta de lanzamiento 50% descuento</Badge>
            </Label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-7xl mx-auto">
          {plans(billingCycle).map((plan) => (
            <Card key={plan.name} className="flex flex-col">
              <CardHeader className="items-center text-center">
                <div className="p-4 bg-primary/10 rounded-full mb-4">
                  {plan.icon}
                </div>
                <CardTitle>{plan.name}</CardTitle>
                <CardDescription>{plan.description}</CardDescription>
              </CardHeader>
              <CardContent className="flex-grow space-y-4">
                <div className="text-3xl font-bold text-center">{plan.price}<span className="text-xl font-normal text-muted-foreground">{plan.priceSuffix}</span></div>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardContent>
                {plan.plan === 'free' || plan.plan === 'gestoria' ? (
                  <Button className="w-full" asChild>
                    <Link href={plan.buttonLink!}>
                      {plan.buttonText}
                    </Link>
                  </Button>
                ) : (
                  // AQUÍ PASAMOS LOS DATOS CORRECTAMENTE:
                  <SubscriptionButton
                      planId={plan.priceId!}
                      user={user}
                      disabled={!plan.priceId}
                      planType={plan.plan} // 'pro' o 'empresa'
                      billingCycle={billingCycle} // 'anual' o 'mensual'
                  />
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}