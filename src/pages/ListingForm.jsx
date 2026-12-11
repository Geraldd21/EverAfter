import "./Home.css";
import "./Suppliers.css";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { supabase } from "../supabaseClient";
import TopBar from "../components/TopBar";
import { useMyProfile } from "../lib/useMyProfile";
import {
  LISTING_BUCKET,
  LISTING_CATEGORIES,
  MAX_LISTING_PHOTO_SIZE,
  PHOTO_EXT_BY_TYPE,
  listingPhotoUrl,
} from "../lib/listings";
import {
  joinFacebookLine,
  normalizeFacebookUrl,
  splitFacebookLine,
} from "../lib/facebook";

const EMPTY = {
  title: "",
  category: LISTING_CATEGORIES[0].name,
  description: "",
  location: "",
  price_note: "",
  contact_email: "",
  contact_phone: "",
  facebook_url: "",
};

// Used for both /suppliers/new and /suppliers/:id/edit
function ListingForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const { me, profile, loading: profileLoading } = useMyProfile();

  const [form, setForm] = useState(EMPTY);
  const [existing, setExisting] = useState(null); // the listing being edited
  const [loadingListing, setLoadingListing] = useState(isEdit);
  const [notAllowed, setNotAllowed] = useState(false);

  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const isSupplier = profile?.account_type === "supplier";

  // When editing: load the listing and make sure it's yours
  useEffect(() => {
    if (!isEdit || !me) return;
    let cancelled = false;

    async function load() {
      const { data, error } = await supabase
        .from("listings")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (cancelled) return;

      if (error || !data || data.supplier_id !== me.id) {
        setNotAllowed(true);
      } else {
        setExisting(data);
        const { text, url } = splitFacebookLine(data.description);
        setForm({
          title: data.title || "",
          category: data.category,
          description: text,
          location: data.location || "",
          price_note: data.price_note || "",
          contact_email: data.contact_email || "",
          contact_phone: data.contact_phone || "",
          facebook_url: url || "",
        });
      }
      setLoadingListing(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [isEdit, id, me]);

  // Preview for a newly chosen photo
  useEffect(() => {
    if (!photoFile) {
      setPhotoPreview("");
      return;
    }
    const url = URL.createObjectURL(photoFile);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photoFile]);

  function setField(name) {
    return (e) => setForm((f) => ({ ...f, [name]: e.target.value }));
  }

  function handlePhotoChange(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;

    if (!PHOTO_EXT_BY_TYPE[file.type]) {
      setMessage("Please choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_LISTING_PHOTO_SIZE) {
      setMessage("Cover photo must not exceed 5MB.");
      return;
    }

    setMessage("");
    setPhotoFile(file);
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const title = form.title.trim();
    if (!title) {
      setMessage("Please enter a title.");
      return;
    }

    const fb = normalizeFacebookUrl(form.facebook_url);
    if (fb.error) {
      setMessage(fb.error);
      return;
    }

    const description = joinFacebookLine(form.description, fb.url);
    if (description.length > 1000) {
      setMessage("Description and Facebook link together can't exceed 1000 characters.");
      return;
    }

    setSaving(true);
    setMessage("");

    // 1. Upload the new cover photo, if any
    let uploadedPath = null;
    if (photoFile) {
      uploadedPath = `${me.id}/${Date.now()}.${PHOTO_EXT_BY_TYPE[photoFile.type]}`;

      const { error: uploadError } = await supabase.storage
        .from(LISTING_BUCKET)
        .upload(uploadedPath, photoFile);

      if (uploadError) {
        setMessage(uploadError.message);
        setSaving(false);
        return;
      }
    }

    const row = {
      title,
      category: form.category,
      description: description || null,
      location: form.location.trim() || null,
      price_note: form.price_note.trim() || null,
      contact_email: form.contact_email.trim() || null,
      contact_phone: form.contact_phone.trim() || null,
      cover_path: uploadedPath || existing?.cover_path || null,
    };

    // 2. Save the row
    const request = isEdit
      ? supabase.from("listings").update(row).eq("id", id).select("id").single()
      : supabase
          .from("listings")
          .insert([{ ...row, supplier_id: me.id }])
          .select("id")
          .single();

    const { data: saved, error: saveError } = await request;

    if (saveError) {
      // Don't leave the new upload orphaned
      if (uploadedPath) {
        await supabase.storage.from(LISTING_BUCKET).remove([uploadedPath]);
      }
      setMessage(saveError.message);
      setSaving(false);
      return;
    }

    // 3. Remove the replaced photo (best effort)
    if (uploadedPath && existing?.cover_path) {
      await supabase.storage.from(LISTING_BUCKET).remove([existing.cover_path]);
    }

    navigate(`/suppliers/${saved.id}`);
  }

  const currentPhoto =
    photoPreview || (existing?.cover_path ? listingPhotoUrl(existing.cover_path) : "");

  let body;
  if (profileLoading || loadingListing) {
    body = <p>Loading...</p>;
  } else if (!isSupplier) {
    body = (
      <div className="suppliers-empty">
        Only supplier accounts can create listings.{" "}
        <Link to="/suppliers" style={{ color: "#c75d7d" }}>Back to suppliers</Link>
      </div>
    );
  } else if (notAllowed) {
    body = (
      <div className="suppliers-empty">
        Listing not found, or you don't have permission to edit it.{" "}
        <Link to="/suppliers" style={{ color: "#c75d7d" }}>Back to suppliers</Link>
      </div>
    );
  } else {
    body = (
      <form className="listing-form" onSubmit={handleSubmit}>
        <label>
          Business / listing title
          <input
            type="text"
            value={form.title}
            maxLength={80}
            onChange={setField("title")}
            placeholder="e.g. Golden Hour Photography"
            required
          />
        </label>

        <div className="row">
          <label>
            Category
            <select value={form.category} onChange={setField("category")}>
              {LISTING_CATEGORIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Location
            <input
              type="text"
              value={form.location}
              maxLength={100}
              onChange={setField("location")}
              placeholder="e.g. Tacloban City, Leyte"
            />
          </label>
        </div>

        <label>
          Price note
          <input
            type="text"
            value={form.price_note}
            maxLength={60}
            onChange={setField("price_note")}
            placeholder="e.g. Packages from ₱25,000"
          />
        </label>

        <label>
          Description
          <textarea
            value={form.description}
            maxLength={1000}
            onChange={setField("description")}
            placeholder="Describe your services, style, and what couples can expect..."
          />
          <span className="hint">{form.description.length}/1000</span>
        </label>

        <div className="row">
          <label>
            Contact email
            <input
              type="email"
              value={form.contact_email}
              maxLength={120}
              onChange={setField("contact_email")}
            />
          </label>

          <label>
            Contact phone
            <input
              type="text"
              value={form.contact_phone}
              maxLength={30}
              onChange={setField("contact_phone")}
            />
          </label>
        </div>

        <label>
          Facebook Page (optional)
          <input
            type="text"
            value={form.facebook_url}
            maxLength={150}
            onChange={setField("facebook_url")}
            placeholder="e.g. facebook.com/GoldenHourPhotography"
          />
          <span className="hint">Must be a public Facebook Page, not a personal profile.</span>
        </label>

        <label>
          Cover photo (JPG, PNG, or WebP, up to 5MB)
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} />
        </label>

        {currentPhoto && <img className="preview" src={currentPhoto} alt="Cover preview" />}

        {message && <p className="form-message">{message}</p>}

        <div className="detail-actions">
          <button type="submit" className="btn-pink" disabled={saving}>
            {saving ? "Saving..." : isEdit ? "Save changes" : "Publish listing"}
          </button>
          <Link
            to={isEdit ? `/suppliers/${id}` : "/suppliers"}
            className="btn-grey"
          >
            Cancel
          </Link>
        </div>
      </form>
    );
  }

  return (
    <div className="home-container">
      <TopBar />
      <main className="suppliers-main" style={{ maxWidth: 780 }}>
        <div className="suppliers-head">
          <h2>{isEdit ? "Edit listing" : "Create a listing"}</h2>
        </div>
        {body}
      </main>
    </div>
  );
}

export default ListingForm;
