// Teklif formundaki marka önerileri (datalist). Liste dışı marka da yazılabilir.
export const VEHICLE_BRANDS = [
  "Alfa Romeo", "Audi", "BMW", "BYD", "Chery", "Chevrolet", "Citroën", "Cupra", "Dacia", "DS",
  "Fiat", "Ford", "Honda", "Hyundai", "Isuzu", "Iveco", "Jaguar", "Jeep", "Kia", "Land Rover",
  "Lexus", "Mazda", "Mercedes-Benz", "MG", "Mini", "Mitsubishi", "Nissan", "Opel", "Peugeot",
  "Porsche", "Renault", "Seat", "Skoda", "Subaru", "Suzuki", "Tesla", "Togg", "Toyota",
  "Volkswagen", "Volvo",
];

const THIS_YEAR = new Date().getFullYear();

/** Model yılı önerileri (yeniden eskiye). */
export const VEHICLE_YEARS = Array.from({ length: 30 }, (_, index) => String(THIS_YEAR + 1 - index));
