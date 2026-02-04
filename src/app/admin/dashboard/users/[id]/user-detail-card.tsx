'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { type User, AuthContext } from "@/context/auth-context";
import { getRoleBadgeClass } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { Mail, Calendar, Building, Phone, MapPin, FileText, Banknote, UserX } from "lucide-react";
import { format } from 'date-fns';
import { es } from "date-fns/locale";
import { InfoRow } from "./info-row";
import { ExtraEmployeesManager } from "./extra-employees-manager";
import { Separator } from "@/components/ui/separator";
import { useState, useEffect, useContext } from 'react';
import { collection, query, where, onSnapshot, getDocs, orderBy, doc, updateDoc } from 'firebase/firestore';
import { db, auth } from "@/lib/firebase/config";
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, LogIn, LogOut, Coffee } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import { signInWithCustomToken } from "firebase/auth";

const storage = getStorage();

const getInitials = (name: string) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
};

export function UserDetailCard({ user }: { user: User }) {
    const { toast } = useToast();
    const router = useRouter();
    const [isImpersonating, setIsImpersonating] = useState(false);
    const { user: adminUser } = useContext(AuthContext);

    const handleImpersonate = async () => {
        if (!adminUser) {
            toast({ variant: "destructive", title: "Error", description: "No se pudo verificar al administrador para realizar esta acción." });
            return;
        }
        if (!confirm(`ADVERTENCIA: Vas a iniciar sesión como ${user.displayName}. Tu sesión de administrador se cerrará y serás redirigido. ¿Estás seguro?`)) {
            return;
        }

        setIsImpersonating(true);
        try {
            const idToken = await adminUser.getIdToken();
            const response = await fetch('/api/admin/impersonate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${idToken}`
                },
                body: JSON.stringify({ userId: user.uid }),
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || 'No se pudo obtener el token de suplantación.');
            }

            const { customToken } = await response.json();

            await signInWithCustomToken(auth, customToken);

            toast({
                title: 'Suplantación Exitosa',
                description: `Has iniciado sesión como ${user.displayName}. Serás redirigido al panel de control.`,
            });

            // Redirect to the user's dashboard in the same tab
            router.push('/dashboard');

        } catch (error: any) {
            console.error("Impersonation failed:", error);
            toast({
                variant: 'destructive',
                title: 'Error de Suplantación',
                description: error.message,
            });
            setIsImpersonating(false);
        }
    };

    const company = user?.company;

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Columna Izquierda */}
            <div className="lg:col-span-1 space-y-6">
                <Card>
                    <CardContent className="pt-6 flex flex-col items-center text-center">
                        <Avatar className="h-24 w-24 mb-4">
                            <AvatarImage src={user.photoURL ?? ''} />
                            <AvatarFallback className="text-3xl">{getInitials(user.displayName || 'S N')}</AvatarFallback>
                        </Avatar>
                        <h2 className="text-xl font-bold">{user.displayName}</h2>
                        <p className="text-muted-foreground">{user.email}</p>
                        <Badge variant="outline" className={cn("mt-2", getRoleBadgeClass(user.role || 'free'))}>
                            {user.role}
                        </Badge>
                        <div className="mt-4 w-full">
                            <EditUserInformation user={user} />
                        </div>
                        <div className="mt-2 w-full border-t pt-4">
                            <Button
                                variant="destructive"
                                size="sm"
                                onClick={handleImpersonate}
                                disabled={isImpersonating || !adminUser || adminUser.uid === user.uid}
                                className="w-full"
                            >
                                {isImpersonating ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                    <UserX className="mr-2 h-4 w-4" />
                                )}
                                Iniciar sesión como Usuario
                            </Button>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Información Básica</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <InfoRow icon={Mail} label="Email" value={user.email} />
                        <InfoRow
                            icon={Calendar}
                            label="Miembro desde"
                            value={user.createdAt ? format((user.createdAt as any).toDate(), "dd 'de' MMMM, yyyy", { locale: es }) : 'N/D'}
                        />
                    </CardContent>
                </Card>
            </div>

            {/* Columna Derecha */}
            <div className="lg:col-span-2 space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Información de la Empresa</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {company ? (
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <InfoRow icon={Building} label="Nombre de la Empresa" value={company.name} />
                                    <InfoRow icon={FileText} label="CIF" value={company.cif} />
                                    <InfoRow icon={Phone} label="Teléfono" value={company.phone} />
                                    <InfoRow icon={Banknote} label="IBAN" value={company.iban} />
                                    <InfoRow
                                        icon={MapPin}
                                        label="Dirección"
                                        value={`${company.address?.addressLine1 || ''}, ${company.address?.city || ''}, ${company.address?.country || ''}`}
                                        className="md:col-span-2"
                                    />
                                    <InfoRow icon={FileText} label="Convenio Colectivo" value={company.convenio} />
                                </div>

                                {/* Sección para editar la información de la empresa */}
                                <div className="pt-4 border-t">
                                    <EditCompanyInformation userId={user.uid} company={company} />
                                </div>
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground">Este usuario no tiene información de empresa configurada.</p>
                        )}
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Empleados</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {user.role === 'empresa' ? (
                            <EmployeeListForCompany userId={user.uid} />
                        ) : (
                            <p className="text-sm text-muted-foreground">Este usuario no es una empresa y no tiene empleados asociados.</p>
                        )}
                    </CardContent>
                </Card>

                {/* Mostrar fichajes de todos los empleados para usuarios empresa */}
                {user.role === 'empresa' && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Fichajes de Todos los Empleados</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <CompanyAllFichajesList userId={user.uid} />
                        </CardContent>
                    </Card>
                )}

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Documentos del Usuario</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <UserDocumentStats userId={user.uid} />
                    </CardContent>
                </Card>

                {/* Sección de Gestión Manual de Asientos Extra - Solo para Empresas */}
                {user.role === 'empresa' && (
                    <ExtraEmployeesManager
                        userId={user.uid}
                        currentExtraSeats={user.extraSeats || 0}
                        userRole={user.role}
                    />
                )}

                {/* Mostrar fichajes solo para usuarios de tipo empleado */}
                {user.role === 'employee' && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Fichajes del Empleado</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <EmployeeFichajesList userId={user.uid} />
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    )
}

// Componente para editar información específica del usuario
function EditUserInformation({ user }: { user: User }) {
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState({
        displayName: user.displayName || '',
        email: user.email || '',
        photoURL: user.photoURL || ''
    });
    const [loading, setLoading] = useState(false);
    const { toast } = useToast();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            // En una implementación real, aquí llamaríamos a una función que actualice
            // la información del usuario en Firestore y posiblemente en Firebase Auth
            // Por ahora, simulamos la actualización

            // Actualizar en Firestore
            const userRef = doc(db, 'users', user.uid);
            await updateDoc(userRef, {
                displayName: formData.displayName,
                email: formData.email,
                photoURL: formData.photoURL
            });

            toast({
                title: "Información actualizada",
                description: "La información del usuario ha sido actualizada correctamente.",
            });

            setIsEditing(false);
        } catch (error) {
            console.error("Error al actualizar la información del usuario:", error);
            toast({
                variant: "destructive",
                title: "Error",
                description: "No se pudo actualizar la información del usuario.",
            });
        } finally {
            setLoading(false);
        }
    };

    if (!isEditing) {
        return (
            <Button
                variant="outline"
                size="sm"
                onClick={() => setIsEditing(true)}
            >
                Editar Información
            </Button>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="displayName">Nombre</Label>
                <Input
                    id="displayName"
                    name="displayName"
                    value={formData.displayName}
                    onChange={handleChange}
                    required
                />
            </div>
            <div className="space-y-2">
                <Label htmlFor="email">Correo Electrónico</Label>
                <Input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                />
            </div>
            <div className="space-y-2">
                <Label htmlFor="photoURL">URL de Foto de Perfil</Label>
                <Input
                    id="photoURL"
                    name="photoURL"
                    type="url"
                    value={formData.photoURL}
                    onChange={handleChange}
                />
            </div>
            <div className="flex space-x-2 pt-2">
                <Button
                    type="submit"
                    disabled={loading}
                >
                    {loading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Guardando...
                        </>
                    ) : "Guardar Cambios"}
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsEditing(false)}
                    disabled={loading}
                >
                    Cancelar
                </Button>
            </div>
        </form>
    );
}

// Componente para editar la información de la empresa
function EditCompanyInformation({ userId, company }: { userId: string, company: any }) {
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState({
        name: company.name || '',
        cif: company.cif || '',
        phone: company.phone || '',
        iban: company.iban || '',
        convenio: company.convenio || '',
        addressLine1: company.address?.addressLine1 || '',
        addressLine2: company.address?.addressLine2 || '',
        city: company.address?.city || '',
        province: company.address?.province || '',
        postalCode: company.address?.postalCode || '',
        country: company.address?.country || 'España',
        logoUrl: company.logoUrl || '',
        brandColor: company.brandColor || '#7EC8E3',
        terminos: company.terminos || '',
        verifactuByDefault: company.verifactuByDefault || false
    });
    const [loading, setLoading] = useState(false);
    const { toast } = useToast();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        const checked = type === 'checkbox' ? (e.target as HTMLInputElement).checked : undefined;

        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };



    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            const companyData = {
                name: formData.name,
                cif: formData.cif,
                phone: formData.phone,
                iban: formData.iban,
                convenio: formData.convenio,
                address: {
                    addressLine1: formData.addressLine1,
                    addressLine2: formData.addressLine2,
                    city: formData.city,
                    province: formData.province,
                    postalCode: formData.postalCode,
                    country: formData.country
                },
                logoUrl: formData.logoUrl,
                brandColor: formData.brandColor,
                terminos: formData.terminos,
                verifactuByDefault: formData.verifactuByDefault
            };

            const userRef = doc(db, 'users', userId);
            await updateDoc(userRef, {
                company: companyData
            });

            toast({
                title: "Información actualizada",
                description: "La información de la empresa ha sido actualizada correctamente.",
            });

            setIsEditing(false);
        } catch (error) {
            console.error("Error al actualizar la información de la empresa:", error);
            toast({
                variant: "destructive",
                title: "Error",
                description: "No se pudo actualizar la información de la empresa.",
            });
        } finally {
            setLoading(false);
        }
    };

    if (!isEditing) {
        return (
            <div className="flex justify-end">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsEditing(true)}
                >
                    Editar Información de Empresa
                </Button>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="name">Nombre de la Empresa</Label>
                    <Input
                        id="name"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        required
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="cif">CIF</Label>
                    <Input
                        id="cif"
                        name="cif"
                        value={formData.cif}
                        onChange={handleChange}
                        required
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="phone">Teléfono</Label>
                    <Input
                        id="phone"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="iban">IBAN</Label>
                    <Input
                        id="iban"
                        name="iban"
                        value={formData.iban}
                        onChange={handleChange}
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="convenio">Convenio Colectivo</Label>
                    <Input
                        id="convenio"
                        name="convenio"
                        value={formData.convenio}
                        onChange={handleChange}
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="brandColor">Color de Marca</Label>
                    <Input
                        id="brandColor"
                        name="brandColor"
                        type="color"
                        value={formData.brandColor}
                        onChange={handleChange}
                    />
                </div>
            </div>

            <div className="space-y-2">
                <Label htmlFor="addressLine1">Dirección Línea 1</Label>
                <Input
                    id="addressLine1"
                    name="addressLine1"
                    value={formData.addressLine1}
                    onChange={handleChange}
                />
            </div>
            <div className="space-y-2">
                <Label htmlFor="addressLine2">Dirección Línea 2 (Opcional)</Label>
                <Input
                    id="addressLine2"
                    name="addressLine2"
                    value={formData.addressLine2}
                    onChange={handleChange}
                />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="city">Ciudad</Label>
                    <Input
                        id="city"
                        name="city"
                        value={formData.city}
                        onChange={handleChange}
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="province">Provincia</Label>
                    <Input
                        id="province"
                        name="province"
                        value={formData.province}
                        onChange={handleChange}
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="postalCode">Código Postal</Label>
                    <Input
                        id="postalCode"
                        name="postalCode"
                        value={formData.postalCode}
                        onChange={handleChange}
                    />
                </div>
            </div>
            <div className="space-y-2">
                <Label htmlFor="country">País</Label>
                <Input
                    id="country"
                    name="country"
                    value={formData.country}
                    onChange={handleChange}
                />
            </div>

            <div className="space-y-2">
                <Label htmlFor="logoUrl">URL del Logo</Label>
                <Input
                    id="logoUrl"
                    name="logoUrl"
                    type="url"
                    value={formData.logoUrl}
                    onChange={handleChange}
                />
            </div>

            <div className="flex items-center space-x-2">
                <input
                    id="verifactuByDefault"
                    name="verifactuByDefault"
                    type="checkbox"
                    checked={formData.verifactuByDefault}
                    onChange={handleChange}
                    className="h-4 w-4"
                />
                <Label htmlFor="verifactuByDefault">Verifactu por defecto</Label>
            </div>

            <div className="space-y-2">
                <Label htmlFor="terminos">Términos y Condiciones</Label>
                <textarea
                    id="terminos"
                    name="terminos"
                    value={formData.terminos}
                    onChange={handleChange}
                    className="w-full p-2 border rounded-md"
                    rows={3}
                />
            </div>

            <div className="flex space-x-2 pt-2">
                <Button
                    type="submit"
                    disabled={loading}
                >
                    {loading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Guardando...
                        </>
                    ) : "Guardar Cambios"}
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsEditing(false)}
                    disabled={loading}
                >
                    Cancelar
                </Button>
            </div>
        </form>
    );
}

// Componente para editar el logo de la empresa
function EditCompanyLogo({ userId, currentLogoUrl }: { userId: string, currentLogoUrl: string }) {
    const [isEditing, setIsEditing] = useState(false);
    const [logoFile, setLogoFile] = useState<File | null>(null);
    const [logoPreview, setLogoPreview] = useState(currentLogoUrl);
    const [loading, setLoading] = useState(false);
    const { toast } = useToast();

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setLogoFile(file);

            // Previsualizar la imagen
            const reader = new FileReader();
            reader.onloadend = () => {
                setLogoPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!logoFile) return;

        setLoading(true);

        try {
            // Subir el archivo a Firebase Storage
            const storageRef = ref(storage, `company-logos/${userId}/${logoFile.name}`);
            await uploadBytes(storageRef, logoFile);
            const downloadURL = await getDownloadURL(storageRef);

            // Actualizar la URL del logo en Firestore
            const userRef = doc(db, 'users', userId);
            await updateDoc(userRef, {
                'company.logoUrl': downloadURL
            });

            toast({
                title: "Logo actualizado",
                description: "El logo de la empresa ha sido actualizado correctamente.",
            });

            setIsEditing(false);
        } catch (error) {
            console.error("Error al actualizar el logo de la empresa:", error);
            toast({
                variant: "destructive",
                title: "Error",
                description: "No se pudo actualizar el logo de la empresa.",
            });
        } finally {
            setLoading(false);
        }
    };

    if (!isEditing) {
        return (
            <Button
                variant="outline"
                size="sm"
                onClick={() => setIsEditing(true)}
            >
                Editar Logo
            </Button>
        );
    }

    return (
        <div className="flex flex-col space-y-2">
            <div className="flex items-center space-x-2">
                <Input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                />
            </div>
            {logoPreview && (
                <div className="mt-2">
                    <img
                        src={logoPreview}
                        alt="Previsualización del logo"
                        className="h-16 w-16 object-contain rounded-md border"
                    />
                </div>
            )}
            <div className="flex space-x-2 pt-2">
                <Button
                    type="button"
                    onClick={handleSubmit}
                    disabled={loading || !logoFile}
                >
                    {loading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Guardando...
                        </>
                    ) : "Guardar Logo"}
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                        setIsEditing(false);
                        setLogoFile(null);
                        setLogoPreview(currentLogoUrl);
                    }}
                    disabled={loading}
                >
                    Cancelar
                </Button>
            </div>
        </div>
    );
}

// Componente para mostrar los fichajes del empleado
function EmployeeFichajesList({ userId }: { userId: string }) {
    const [fichajes, setFichajes] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!userId) return;

        const q = query(
            collection(db, 'fichajes'),
            where('employeeId', '==', userId)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const fetchedFichajes = snapshot.docs.map(docSnap => {
                const data = docSnap.data();
                return {
                    id: docSnap.id,
                    ...data,
                    timestamp: data.timestamp?.toDate ? data.timestamp.toDate() : new Date(),
                };
            });

            // Ordenar localmente después de recibir los datos
            fetchedFichajes.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

            setFichajes(fetchedFichajes);
            setLoading(false);
        }, (err) => {
            setError(err.message);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [userId]);

    if (loading) {
        return <div className="flex justify-center items-center h-12">
            <div className="h-4 w-4 rounded-full border-2 border-primary border-t-transparent animate-spin"></div>
        </div>;
    }

    if (error) {
        return <p className="text-sm text-destructive">Error al cargar fichajes: {error}</p>;
    }

    if (fichajes.length === 0) {
        return <p className="text-sm text-muted-foreground">Este empleado no tiene fichajes registrados.</p>;
    }

    return (
        <div className="space-y-2">
            <p className="text-sm text-muted-foreground mb-2">
                Este empleado tiene {fichajes.length} fichaje(s):
            </p>
            <div className="space-y-2 max-h-60 overflow-y-auto">
                {fichajes.map((fichaje) => (
                    <div key={fichaje.id} className="flex items-center justify-between p-3 bg-muted rounded-md">
                        <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-full ${fichaje.type === 'Entrada' ? 'bg-green-500/20' : fichaje.type === 'Salida' ? 'bg-red-500/20' : 'bg-yellow-500/20'}`}>
                                {fichaje.type === 'Entrada' ? (
                                    <LogIn className="h-4 w-4 text-green-500" />
                                ) : fichaje.type === 'Salida' ? (
                                    <LogOut className="h-4 w-4 text-red-500" />
                                ) : (
                                    <Coffee className="h-4 w-4 text-yellow-500" />
                                )}
                            </div>
                            <div>
                                <p className="text-sm font-medium">{fichaje.type}</p>
                                <p className="text-xs text-muted-foreground">
                                    {fichaje.timestamp instanceof Date
                                        ? fichaje.timestamp.toLocaleDateString('es-ES', {
                                            day: '2-digit',
                                            month: '2-digit',
                                            year: 'numeric',
                                            hour: '2-digit',
                                            minute: '2-digit'
                                        })
                                        : new Date(fichaje.timestamp).toLocaleDateString('es-ES', {
                                            day: '2-digit',
                                            month: '2-digit',
                                            year: 'numeric',
                                            hour: '2-digit',
                                            minute: '2-digit'
                                        })
                                    }
                                </p>
                            </div>
                        </div>
                        <Badge variant="outline" className="text-xs">
                            {fichaje.workModality || 'N/A'}
                        </Badge>
                    </div>
                ))}
            </div>
        </div>
    );
}

// Componente para mostrar los fichajes de todos los empleados de una empresa
function CompanyAllFichajesList({ userId }: { userId: string }) {
    const [fichajes, setFichajes] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!userId) return;

        // Primero obtenemos todos los empleados de la empresa
        const employeesQuery = query(
            collection(db, 'employees'),
            where('ownerId', '==', userId)
        );

        const unsubscribe = onSnapshot(employeesQuery, async (employeesSnapshot) => {
            const employeeIds = employeesSnapshot.docs.map(doc => doc.id);

            if (employeeIds.length === 0) {
                setFichajes([]);
                setLoading(false);
                return;
            }

            // Luego obtenemos los fichajes de todos esos empleados
            // Como Firestore no permite 'in' con más de 10 valores, tendremos que hacer consultas múltiples
            // Dividimos en grupos de 10 para cumplir con el límite de 'in'
            const allFichajesPromises = [];
            for (let i = 0; i < employeeIds.length; i += 10) {
                const batch = employeeIds.slice(i, i + 10);
                const fichajesQuery = query(
                    collection(db, 'fichajes'),
                    where('employeeId', 'in', batch)
                );
                allFichajesPromises.push(getDocs(fichajesQuery));
            }

            try {
                const fichajesSnapshots = await Promise.all(allFichajesPromises);
                const allFichajes: any[] = [];

                fichajesSnapshots.forEach(snapshot => {
                    snapshot.forEach(docSnap => {
                        const data = docSnap.data();
                        allFichajes.push({
                            id: docSnap.id,
                            ...data,
                            timestamp: data.timestamp?.toDate ? data.timestamp.toDate() : new Date(),
                        });
                    });
                });

                // Ordenar localmente por timestamp (más recientes primero)
                allFichajes.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

                setFichajes(allFichajes);
                setLoading(false);
            } catch (err: any) {
                setError(err.message || 'Error desconocido');
                setLoading(false);
            }
        }, (err) => {
            setError(err.message);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [userId]);

    if (loading) {
        return <div className="flex justify-center items-center h-12">
            <div className="h-4 w-4 rounded-full border-2 border-primary border-t-transparent animate-spin"></div>
        </div>;
    }

    if (error) {
        return <p className="text-sm text-destructive">Error al cargar fichajes: {error}</p>;
    }

    if (fichajes.length === 0) {
        return <p className="text-sm text-muted-foreground">Esta empresa no tiene fichajes registrados.</p>;
    }

    return (
        <div className="space-y-2">
            <p className="text-sm text-muted-foreground mb-2">
                Esta empresa tiene {fichajes.length} fichaje(s) registrados de todos sus empleados:
            </p>
            <div className="space-y-2 max-h-60 overflow-y-auto">
                {fichajes.map((fichaje) => (
                    <div key={fichaje.id} className="flex items-center justify-between p-3 bg-muted rounded-md">
                        <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-full ${fichaje.type === 'Entrada' ? 'bg-green-500/20' : fichaje.type === 'Salida' ? 'bg-red-500/20' : 'bg-yellow-500/20'}`}>
                                {fichaje.type === 'Entrada' ? (
                                    <LogIn className="h-4 w-4 text-green-500" />
                                ) : fichaje.type === 'Salida' ? (
                                    <LogOut className="h-4 w-4 text-red-500" />
                                ) : (
                                    <Coffee className="h-4 w-4 text-yellow-500" />
                                )}
                            </div>
                            <div>
                                <p className="text-sm font-medium">{fichaje.employeeName || 'Empleado'}</p>
                                <p className="text-xs text-muted-foreground">
                                    {fichaje.type} - {fichaje.timestamp instanceof Date
                                        ? fichaje.timestamp.toLocaleDateString('es-ES', {
                                            day: '2-digit',
                                            month: '2-digit',
                                            year: 'numeric',
                                            hour: '2-digit',
                                            minute: '2-digit'
                                        })
                                        : new Date(fichaje.timestamp).toLocaleDateString('es-ES', {
                                            day: '2-digit',
                                            month: '2-digit',
                                            year: 'numeric',
                                            hour: '2-digit',
                                            minute: '2-digit'
                                        })
                                    }
                                </p>
                            </div>
                        </div>
                        <Badge variant="outline" className="text-xs">
                            {fichaje.workModality || 'N/A'}
                        </Badge>
                    </div>
                ))}
            </div>
        </div>
    );
}

// Componente para mostrar la lista de empleados de una empresa
function EmployeeListForCompany({ userId }: { userId: string }) {
    const [employees, setEmployees] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!userId) return;

        const q = query(collection(db, 'employees'), where('ownerId', '==', userId));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const fetchedEmployees = snapshot.docs.map(docSnap => {
                const data = docSnap.data();
                return {
                    id: docSnap.id,
                    ...data,
                };
            });
            setEmployees(fetchedEmployees);
            setLoading(false);
        }, (err) => {
            setError(err.message);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [userId]);

    if (loading) {
        return <div className="flex justify-center items-center h-12">
            <div className="h-4 w-4 rounded-full border-2 border-primary border-t-transparent animate-spin"></div>
        </div>;
    }

    if (error) {
        return <p className="text-sm text-destructive">Error al cargar empleados: {error}</p>;
    }

    if (employees.length === 0) {
        return <p className="text-sm text-muted-foreground">Esta empresa no tiene empleados registrados.</p>;
    }

    return (
        <div className="space-y-2">
            <p className="text-sm text-muted-foreground mb-2">
                Esta empresa tiene {employees.length} empleado(s):
            </p>
            <div className="space-y-2 max-h-60 overflow-y-auto">
                {employees.map((employee) => (
                    <div key={employee.id} className="flex items-center justify-between p-3 bg-muted rounded-md">
                        <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8">
                                <AvatarFallback className="text-xs">
                                    {employee.name ? employee.name.split(' ').map((n: string) => n[0]).join('') : 'NN'}
                                </AvatarFallback>
                            </Avatar>
                            <div>
                                <p className="text-sm font-medium">{employee.name}</p>
                                <p className="text-xs text-muted-foreground">{employee.email}</p>
                            </div>
                        </div>
                        <Badge variant="outline" className="text-xs">
                            {employee.position || 'Posición no especificada'}
                        </Badge>
                    </div>
                ))}
            </div>
        </div>
    );
}

// Componente para mostrar el historial de actividad del usuario
function UserActivityTimeline({ userId, userRole }: { userId: string, userRole: string }) {
    const [timelineEvents, setTimelineEvents] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!userId) return;

        const fetchTimelineEvents = async () => {
            setLoading(true);

            // Crear eventos básicos basados en la información del usuario
            const events = [];

            // Evento de creación de cuenta
            if (typeof window !== 'undefined') {
                // Simulamos la fecha de creación si está disponible en el objeto usuario
                // En una implementación real, esto vendría de los datos del usuario o de logs
                events.push({
                    id: 'creation',
                    title: 'Cuenta creada',
                    description: `El usuario se registró en la plataforma`,
                    timestamp: new Date(), // En una implementación real, sería la fecha de creación real
                    type: 'creation',
                    icon: '👤'
                });

                // Evento de primer rol
                if (userRole) {
                    events.push({
                        id: 'first-role',
                        title: 'Asignación de rol',
                        description: `Se asignó el rol de "${userRole}" al usuario`,
                        timestamp: new Date(), // En una implementación real, sería la fecha real de asignación
                        type: 'role',
                        icon: '🏷️'
                    });
                }
            }

            // En una implementación real, aquí se consultarían los logs de auditoría
            // Por ahora, simulamos algunos eventos

            // Simular eventos de auditoría si existen
            try {
                const auditQuery = query(
                    collection(db, 'audit-logs'),
                    where('targetUserId', '==', userId),
                    orderBy('timestamp', 'desc')
                );

                const auditSnapshot = await getDocs(auditQuery);

                auditSnapshot.forEach(doc => {
                    const data = doc.data();
                    events.push({
                        id: doc.id,
                        title: data.action || 'Evento',
                        description: `Acción realizada: ${data.action}`,
                        timestamp: data.timestamp?.toDate ? data.timestamp.toDate() : new Date(),
                        type: 'audit',
                        icon: '📝'
                    });
                });
            } catch (error) {
                console.error('Error al cargar eventos de auditoría:', error);
            }

            // Ordenar eventos por fecha (más recientes primero)
            events.sort((a, b) =>
                (b.timestamp instanceof Date ? b.timestamp.getTime() : new Date(b.timestamp).getTime()) -
                (a.timestamp instanceof Date ? a.timestamp.getTime() : new Date(a.timestamp).getTime())
            );

            setTimelineEvents(events);
            setLoading(false);
        };

        fetchTimelineEvents();
    }, [userId, userRole]);

    if (loading) {
        return <div className="flex justify-center items-center h-12">
            <div className="h-4 w-4 rounded-full border-2 border-primary border-t-transparent animate-spin"></div>
        </div>;
    }

    if (timelineEvents.length === 0) {
        return <p className="text-sm text-muted-foreground">No hay eventos registrados para este usuario.</p>;
    }

    return (
        <div className="space-y-4">
            {timelineEvents.map((event, index) => (
                <div key={event.id || index} className="flex items-start gap-3 pb-4 last:pb-0">
                    <div className="flex flex-col items-center">
                        <div className="text-lg">{event.icon}</div>
                        {index < timelineEvents.length - 1 && (
                            <div className="h-full w-0.5 bg-muted my-1 flex-grow"></div>
                        )}
                    </div>
                    <div className="flex-1 pb-4">
                        <h4 className="font-medium">{event.title}</h4>
                        <p className="text-sm text-muted-foreground">{event.description}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                            {event.timestamp instanceof Date
                                ? event.timestamp.toLocaleDateString('es-ES', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                })
                                : new Date(event.timestamp).toLocaleDateString('es-ES', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                })
                            }
                        </p>
                    </div>
                </div>
            ))}
        </div>
    );
}

// Componente para mostrar estadísticas de documentos del usuario
function UserDocumentStats({ userId }: { userId: string }) {
    const [stats, setStats] = useState<Record<string, number>>({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!userId) return;

        const fetchStats = async () => {
            setLoading(true);
            const collections = ['invoices', 'expenses', 'projects', 'tasks', 'contacts', 'employees', 'payrolls', 'absences', 'fichajes'];
            const statsResult: Record<string, number> = {};

            for (const collectionName of collections) {
                try {
                    const q = query(collection(db, collectionName), where('ownerId', '==', userId));
                    const snapshot = await getDocs(q);
                    statsResult[collectionName] = snapshot.size;
                } catch (error) {
                    // Si hay un error al acceder a una colección (por ejemplo, si no existe), simplemente no incluimos esa estadística
                    console.error(`Error al contar ${collectionName}:`, error);
                    statsResult[collectionName] = 0;
                }
            }

            setStats(statsResult);
            setLoading(false);
        };

        fetchStats();
    }, [userId]);

    if (loading) {
        return <div className="flex justify-center items-center h-12">
            <div className="h-4 w-4 rounded-full border-2 border-primary border-t-transparent animate-spin"></div>
        </div>;
    }

    // Traducción de nombres de colecciones
    const collectionNames: Record<string, string> = {
        'invoices': 'Facturas',
        'expenses': 'Gastos',
        'projects': 'Proyectos',
        'tasks': 'Tareas',
        'contacts': 'Contactos',
        'employees': 'Empleados',
        'payrolls': 'Nóminas',
        'absences': 'Ausencias',
        'fichajes': 'Registros de Punto'
    };

    return (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {Object.entries(stats).map(([collection, count]) => (
                <div key={collection} className="p-3 bg-muted rounded-md text-center">
                    <p className="text-lg font-semibold">{count}</p>
                    <p className="text-xs text-muted-foreground">{collectionNames[collection] || collection}</p>
                </div>
            ))}
        </div>
    );
}