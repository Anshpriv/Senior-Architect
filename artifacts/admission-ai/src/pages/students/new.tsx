import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useCreateStudent } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { Loader2, ArrowLeft } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const studentSchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional().or(z.literal('')),
  gender: z.string().optional(),
  dateOfBirth: z.string().optional(),
  category: z.string().optional(),
  faculty: z.string().optional(),
  departmentId: z.coerce.number().optional(),
  
  // Academic
  sscScore: z.coerce.number().min(0).max(100).optional(),
  hscScore: z.coerce.number().min(0).max(100).optional(),
  graduationScore: z.coerce.number().min(0).max(100).optional(),
  
  // Admission
  registration: z.string().optional(),
  abcId: z.string().optional(),
});

type StudentFormValues = z.infer<typeof studentSchema>;

export default function NewStudent() {
  const [, setLocation] = useLocation();
  const createStudent = useCreateStudent();
  const [activeTab, setActiveTab] = useState("personal");

  const form = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
    },
  });

  const onSubmit = (data: StudentFormValues) => {
    // Clean up empty strings to undefined
    const cleanedData = Object.fromEntries(
      Object.entries(data).map(([k, v]) => [k, v === '' ? undefined : v])
    );

    createStudent.mutate({ data: cleanedData as any }, {
      onSuccess: (student) => {
        toast.success("Student created successfully");
        setLocation(`/students/${student.id}`);
      },
      onError: () => {
        toast.error("Failed to create student");
      }
    });
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => setLocation('/students')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">New Student</h1>
          <p className="text-muted-foreground mt-1">Create a new student record.</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="w-full justify-start border-b rounded-none p-0 h-auto bg-transparent mb-6">
              <TabsTrigger value="personal" className="data-[state=active]:border-primary data-[state=active]:bg-transparent border-b-2 border-transparent rounded-none px-6 py-3">Personal Details</TabsTrigger>
              <TabsTrigger value="academic" className="data-[state=active]:border-primary data-[state=active]:bg-transparent border-b-2 border-transparent rounded-none px-6 py-3">Academic</TabsTrigger>
              <TabsTrigger value="admission" className="data-[state=active]:border-primary data-[state=active]:bg-transparent border-b-2 border-transparent rounded-none px-6 py-3">Admission</TabsTrigger>
            </TabsList>

            <TabsContent value="personal" className="mt-0 outline-none">
              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle>Personal Information</CardTitle>
                  <CardDescription>Basic contact and identity details.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full Name *</FormLabel>
                          <FormControl><Input placeholder="John Doe" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email Address</FormLabel>
                          <FormControl><Input placeholder="john@example.com" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone Number</FormLabel>
                          <FormControl><Input placeholder="+91 9876543210" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="gender"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Gender</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="M">Male</SelectItem>
                              <SelectItem value="F">Female</SelectItem>
                              <SelectItem value="Other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Category</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="OPEN">OPEN</SelectItem>
                              <SelectItem value="OBC">OBC</SelectItem>
                              <SelectItem value="SC">SC</SelectItem>
                              <SelectItem value="ST">ST</SelectItem>
                              <SelectItem value="NT">NT</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="dateOfBirth"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Date of Birth</FormLabel>
                          <FormControl><Input type="date" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="flex justify-end pt-4">
                    <Button type="button" onClick={() => setActiveTab("academic")}>Next: Academic Details</Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="academic" className="mt-0 outline-none">
              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle>Academic Records</CardTitle>
                  <CardDescription>Previous academic performance scores.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <FormField
                      control={form.control}
                      name="sscScore"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>10th (SSC) Score %</FormLabel>
                          <FormControl><Input type="number" step="0.01" placeholder="85.5" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="hscScore"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>12th (HSC) Score %</FormLabel>
                          <FormControl><Input type="number" step="0.01" placeholder="78.0" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="graduationScore"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Graduation Score %</FormLabel>
                          <FormControl><Input type="number" step="0.01" placeholder="82.0" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="flex justify-between pt-4">
                    <Button type="button" variant="outline" onClick={() => setActiveTab("personal")}>Back</Button>
                    <Button type="button" onClick={() => setActiveTab("admission")}>Next: Admission Details</Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="admission" className="mt-0 outline-none">
              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle>Admission Context</CardTitle>
                  <CardDescription>Institutional registration details.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="faculty"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Faculty / Program</FormLabel>
                          <FormControl><Input placeholder="B.Tech Computer Science" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="registration"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Registration Number</FormLabel>
                          <FormControl><Input placeholder="REG-2025-XXXX" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="abcId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>ABC ID</FormLabel>
                          <FormControl><Input placeholder="Academic Bank of Credits ID" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="flex justify-between pt-8 border-t">
                    <Button type="button" variant="outline" onClick={() => setActiveTab("academic")}>Back</Button>
                    <Button type="submit" disabled={createStudent.isPending}>
                      {createStudent.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Create Student Record
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </form>
      </Form>
    </div>
  );
}

import { useState } from "react";
