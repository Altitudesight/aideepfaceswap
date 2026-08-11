
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { PlusCircle, MinusCircle } from 'lucide-react';

interface PricingPlan {
  id?: string;
  name: string;
  tier: string;
  price: number;
  credits: number;
  features: Record<string, any>;
  is_active: boolean;
}

interface PricingPlanFormProps {
  plan: PricingPlan | null;
  onSave: (plan: PricingPlan) => void;
  onCancel: () => void;
}

export default function PricingPlanForm({ plan, onSave, onCancel }: PricingPlanFormProps) {
  const [formData, setFormData] = useState<PricingPlan>({
    name: '',
    tier: 'starter',
    price: 0,
    credits: 0,
    features: {},
    is_active: true,
  });
  const [featureKeys, setFeatureKeys] = useState<string[]>([]);
  const [featureValues, setFeatureValues] = useState<Record<string, any>>({});
  const [newFeatureKey, setNewFeatureKey] = useState('');
  const [newFeatureValue, setNewFeatureValue] = useState('');

  useEffect(() => {
    if (plan) {
      setFormData(plan);
      
      // Extract feature keys and values from plan
      const keys = Object.keys(plan.features || {});
      setFeatureKeys(keys);
      
      const values = { ...plan.features };
      setFeatureValues(values);
    }
  }, [plan]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'number') {
      setFormData({
        ...formData,
        [name]: parseFloat(value),
      });
    } else {
      setFormData({
        ...formData,
        [name]: value,
      });
    }
  };

  const handleTierChange = (value: string) => {
    setFormData({
      ...formData,
      tier: value,
    });
  };

  const handleIsActiveChange = (checked: boolean) => {
    setFormData({
      ...formData,
      is_active: checked,
    });
  };

  const addFeature = () => {
    if (newFeatureKey.trim() === '') return;
    
    // Add the new feature
    const updatedKeys = [...featureKeys, newFeatureKey];
    setFeatureKeys(updatedKeys);
    
    const updatedValues = { 
      ...featureValues, 
      [newFeatureKey]: newFeatureValue.trim() === '' ? true : newFeatureValue 
    };
    setFeatureValues(updatedValues);
    
    // Reset input fields
    setNewFeatureKey('');
    setNewFeatureValue('');
  };

  const removeFeature = (key: string) => {
    const updatedKeys = featureKeys.filter(k => k !== key);
    setFeatureKeys(updatedKeys);
    
    const updatedValues = { ...featureValues };
    delete updatedValues[key];
    setFeatureValues(updatedValues);
  };

  const handleUpdateFeatureValue = (key: string, value: string) => {
    setFeatureValues({
      ...featureValues,
      [key]: value,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Combine feature keys and values into features object
    const features = featureKeys.reduce((acc, key) => {
      acc[key] = featureValues[key];
      return acc;
    }, {} as Record<string, any>);
    
    onSave({
      ...formData,
      features,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label htmlFor="name">Plan Name</Label>
          <Input
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="tier">Tier</Label>
          <Select 
            onValueChange={handleTierChange} 
            defaultValue={formData.tier}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select a tier" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="starter">Starter</SelectItem>
              <SelectItem value="professional">Professional</SelectItem>
              <SelectItem value="enterprise">Enterprise</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="price">Price (USD)</Label>
          <Input
            id="price"
            name="price"
            type="number"
            step="0.01"
            value={formData.price}
            onChange={handleChange}
            required
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="credits">Credits</Label>
          <Input
            id="credits"
            name="credits"
            type="number"
            value={formData.credits}
            onChange={handleChange}
            required
          />
        </div>
        
        <div className="space-y-2 md:col-span-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="isActive">Active</Label>
            <Switch 
              id="isActive"
              checked={formData.is_active}
              onCheckedChange={handleIsActiveChange}
            />
          </div>
        </div>
      </div>
      
      <div className="pt-4 border-t">
        <h3 className="text-lg font-medium mb-4">Features</h3>
        
        {featureKeys.map((key) => (
          <div key={key} className="flex gap-4 items-center mb-2">
            <div className="grow">
              <Label className="text-sm">{key}</Label>
              <Input
                value={featureValues[key]?.toString() || ''}
                onChange={(e) => handleUpdateFeatureValue(key, e.target.value)}
                placeholder="Feature value"
              />
            </div>
            <Button 
              type="button" 
              variant="outline" 
              size="icon"
              onClick={() => removeFeature(key)}
              className="mt-5"
            >
              <MinusCircle className="h-4 w-4" />
            </Button>
          </div>
        ))}
        
        <div className="flex gap-4 items-end mt-4">
          <div className="grow">
            <Label htmlFor="newFeatureKey" className="text-sm">New Feature</Label>
            <Input
              id="newFeatureKey"
              value={newFeatureKey}
              onChange={(e) => setNewFeatureKey(e.target.value)}
              placeholder="Feature name"
            />
          </div>
          <div className="grow">
            <Label htmlFor="newFeatureValue" className="text-sm">Value</Label>
            <Input
              id="newFeatureValue"
              value={newFeatureValue}
              onChange={(e) => setNewFeatureValue(e.target.value)}
              placeholder="Feature value (optional)"
            />
          </div>
          <Button 
            type="button" 
            variant="outline" 
            size="icon"
            onClick={addFeature}
          >
            <PlusCircle className="h-4 w-4" />
          </Button>
        </div>
      </div>
      
      <div className="flex justify-end gap-4 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">
          {plan ? 'Update Plan' : 'Create Plan'}
        </Button>
      </div>
    </form>
  );
}
