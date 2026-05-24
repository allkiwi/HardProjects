import { useParams } from "wouter";
import { useListMembers, useAddMember, useRemoveMember, getListMembersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Users, UserMinus, Plus, Shield } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";

const memberSchema = z.object({
  name: z.string().min(1, "Name required"),
  email: z.string().email("Invalid email"),
  role: z.string().min(1, "Role required"),
});

export default function Team() {
  const params = useParams();
  const projectId = Number(params.id);
  const queryClient = useQueryClient();

  const { data: members, isLoading } = useListMembers(projectId, {
    query: {
      enabled: !!projectId,
      queryKey: getListMembersQueryKey(projectId)
    }
  });

  const addMember = useAddMember();
  const removeMember = useRemoveMember();

  const [isAddOpen, setIsAddOpen] = useState(false);

  const form = useForm<z.infer<typeof memberSchema>>({
    resolver: zodResolver(memberSchema),
    defaultValues: { name: "", email: "", role: "" },
  });

  const onSubmit = (values: z.infer<typeof memberSchema>) => {
    addMember.mutate({ projectId, data: values }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListMembersQueryKey(projectId) });
        setIsAddOpen(false);
        form.reset();
      }
    });
  };

  const handleRemove = (memberId: number) => {
    removeMember.mutate({ projectId, memberId }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListMembersQueryKey(projectId) })
    });
  };

  if (isLoading) {
    return <div className="space-y-4"><Skeleton className="h-10 w-48" /><Skeleton className="h-[400px]" /></div>;
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Project Roster</h1>
          <p className="text-muted-foreground">Manage personnel and access</p>
        </div>
        
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2"/> Add Member</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Personnel</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem><FormLabel>Name</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
                )} />
                <FormField control={form.control} name="email" render={({ field }) => (
                  <FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" {...field} /></FormControl></FormItem>
                )} />
                <FormField control={form.control} name="role" render={({ field }) => (
                  <FormItem><FormLabel>Role</FormLabel><FormControl><Input placeholder="e.g. Lead Engineer" {...field} /></FormControl></FormItem>
                )} />
                <DialogFooter><Button type="submit" disabled={addMember.isPending}>Add Member</Button></DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="bg-card">
        <CardContent className="p-0">
          <div className="divide-y divide-border">
            {members?.map(member => (
              <div key={member.id} className="flex items-center justify-between p-4 hover:bg-muted/20 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center font-bold font-mono">
                    {member.name.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">{member.name}</p>
                    <p className="text-xs text-muted-foreground">{member.email}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-4">
                  <Badge variant="outline" className="font-mono text-[10px] uppercase bg-background">{member.role}</Badge>
                  <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={() => handleRemove(member.id)}>
                    <UserMinus className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
            {members?.length === 0 && (
              <div className="p-8 text-center text-muted-foreground">No personnel assigned to this project.</div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
