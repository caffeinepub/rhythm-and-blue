import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Music } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { UserProfile } from "../backend";
import { Variant_admin_student } from "../backend";

interface Props {
  isAdmin: boolean;
  onSave: (profile: UserProfile) => Promise<void>;
  saving: boolean;
}

export default function ProfileSetupPage({ isAdmin, onSave, saving }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Name is required");
      return;
    }
    const profile: UserProfile = {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      joinedAt: BigInt(Date.now()),
      role: isAdmin
        ? Variant_admin_student.admin
        : Variant_admin_student.student,
    };
    try {
      await onSave(profile);
    } catch {
      toast.error("Failed to save profile");
    }
  };

  return (
    <div className="h-full flex flex-col items-center justify-center page-bg px-6 fade-in">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-2xl purple-gradient flex items-center justify-center mb-4 shadow-purple-glow">
            <Music className="w-8 h-8 text-white" />
          </div>
          <h1 className="font-display font-bold text-2xl text-foreground">
            Set Up Your Profile
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {isAdmin ? "You're joining as Admin" : "Welcome, new dancer!"}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="glass-card rounded-2xl p-6 space-y-4"
        >
          <div>
            <Label htmlFor="name" className="text-muted-foreground text-sm">
              Full Name *
            </Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              className="mt-1 bg-input border-border"
              required
            />
          </div>
          <div>
            <Label htmlFor="email" className="text-muted-foreground text-sm">
              Email
            </Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@example.com"
              className="mt-1 bg-input border-border"
            />
          </div>
          <div>
            <Label htmlFor="phone" className="text-muted-foreground text-sm">
              Phone
            </Label>
            <Input
              id="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 555 000 0000"
              className="mt-1 bg-input border-border"
            />
          </div>
          <Button
            type="submit"
            disabled={saving}
            className="w-full h-12 font-semibold rounded-xl purple-gradient text-white border-0 mt-2"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Saving...
              </>
            ) : (
              "Enter Studio"
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
