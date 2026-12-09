import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  MessageCircle,
  UserRound,
  Clock3,
  Heart,
  MessageSquare,
  Image as ImageIcon,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { apiRequest, getStoredProfile } from "../../lib/api";
import FollowButton from "./FollowButton";
import "./FollowButton.css";
import "./Profile.css";
import "./Dashboard.css";

const API_ORIGIN = (
  import.meta.env.VITE_API_URL || "http://localhost:5001/api"
).replace(/\/api\/?$/, "");

function getImageUrl(image) {
  if (!image) return "";
  if (/^https?:\/\//i.test(image)) return image;
  return `${API_ORIGIN}${image.startsWith("/") ? "" : "/"}${image}`;
}

function getInitials(name = "User") {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function formatPostTime(value) {
  if (!value) return "Recently";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Recently";

  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (seconds < 60) return "Just now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return date.toLocaleDateString();
}

function ProfileAvatar({ name, avatar, large = false }) {
  const [imageFailed, setImageFailed] = useState(false);
  const imageUrl = getImageUrl(avatar);

  return (
    <div
      className={`profile-avatar-wrapper ${
        large ? "profile-avatar-large" : ""
      }`}
    >
      {imageUrl && !imageFailed ? (
        <img
          src={imageUrl}
          alt={`${name}'s profile`}
          className="profile-avatar"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <div className="profile-avatar profile-avatar-placeholder">
          {getInitials(name)}
        </div>
      )}
    </div>
  );
}

function PublicPost({ post }) {
  const author =
    post.author && typeof post.author === "object" ? post.author : {};

  const images = Array.isArray(post.images) ? post.images : [];
  const likes = post.likesCount ?? post.likes?.length ?? 0;
  const comments = post.commentsCount ?? post.comments?.length ?? 0;

  return (
    <article className="ks-post-card">
      <div className="ks-post-header">
        <ProfileAvatar
          name={author.name || "Kampusly Student"}
          avatar={author.avatar}
        />

        <div className="ks-post-author">
          <strong>{author.name || "Kampusly Student"}</strong>
          <span>
            <Clock3 size={13} />
            {formatPostTime(post.createdAt)}
          </span>
        </div>
      </div>

      <span className="ks-post-category">
        {post.category || "Campus life"}
      </span>

      {post.text && <p className="ks-post-text">{post.text}</p>}

      {images.length > 0 && (
        <div className={`ks-post-image-gallery ks-image-count-${images.length}`}>
          {images.map((image, index) => (
            <img
              key={`${post._id || "post"}-${index}`}
              src={getImageUrl(image)}
              alt={`Post attachment ${index + 1}`}
              loading="lazy"
            />
          ))}
        </div>
      )}

      <div className="ks-post-stats">
        <span>{likes} likes</span>
        <span>{comments} comments</span>
      </div>

      <div className="ks-post-actions">
        <span className="ks-post-action">
          <Heart size={18} />
          Like
        </span>

        <span className="ks-post-action">
          <MessageSquare size={18} />
          Comment
        </span>
      </div>
    </article>
  );
}

export default function UserProfile() {
  const { userId } = useParams();
  const navigate = useNavigate();

  const storedUser = getStoredProfile();
  const currentUserId = storedUser?._id || storedUser?.id;

  const [profile, setProfile] = useState(null);
  const [vendor, setVendor] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [messaging, setMessaging] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiRequest(`/users/${userId}`);

      setProfile(response.profile || null);
      setPosts(Array.isArray(response.posts) ? response.posts : []);
      if (["seller", "food_vendor", "laundry_provider", "grocery_shopper", "school_items_vendor"].includes(response.profile?.role)) {
        try {
          const vendorResponse = await apiRequest(`/vendors/${userId}`);
          setVendor(vendorResponse.vendor || null);
        } catch {
          setVendor(null);
        }
      } else {
        setVendor(null);
      }
    } catch (err) {
      setError(err.message || "Could not load this profile.");
      setProfile(null);
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const startConversation = async () => {
    if (!profile || messaging) return;

    const targetId = profile._id || profile.id;

    if (String(targetId) === String(currentUserId)) return;

    setMessaging(true);
    setError("");

    try {
      const response = await apiRequest(`/messages/${targetId}`, {
        method: "POST",
      });

      navigate("/student/messages", {
        state: {
          conversationId: response.conversation._id,
        },
      });
    } catch (err) {
      setError(err.message || "Could not start a conversation.");
    } finally {
      setMessaging(false);
    }
  };

  const handleFollowChange = (isFollowing, data) => {
    setProfile((current) => {
      if (!current) return current;

      return {
        ...current,
        isFollowing,
        followersCount:
          typeof data.followersCount === "number"
            ? data.followersCount
            : Math.max(
                0,
                (current.followersCount || 0) + (isFollowing ? 1 : -1)
              ),
        followingCount:
          typeof data.followingCount === "number"
            ? data.followingCount
            : current.followingCount,
      };
    });
  };

  if (loading) {
    return (
      <main className="kampusly-profile-page">
        <div className="notifications-empty">
          <UserRound size={32} />
          <h3>Loading profile...</h3>
        </div>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="kampusly-profile-page">
        <div className="notifications-empty">
          <h3>Couldn't load profile</h3>
          <p>{error || "This profile may no longer be available."}</p>
          <button type="button" onClick={loadProfile}>
            Try again
          </button>
        </div>
      </main>
    );
  }

  const profileId = profile._id || profile.id;
  const ownProfile = String(profileId) === String(currentUserId);

  return (
    <div className="kampusly-profile-page">
      <header className="profile-topbar">
        <button
          type="button"
          className="profile-back-button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
        >
          <ArrowLeft size={20} />
        </button>

        <div className="profile-topbar-title">
          <h1>Profile</h1>
          <p>Campus community member</p>
        </div>

        {!ownProfile && (
          <button
            type="button"
            className="profile-edit-button"
            onClick={startConversation}
            disabled={messaging}
          >
            <MessageCircle size={16} />
            <span>{messaging ? "Opening..." : "Message"}</span>
          </button>
        )}
      </header>

      <main className="profile-layout">
        <section className="profile-main-column">
          <div className="profile-hero-card">
            <div className="profile-cover" />

            <div className="profile-hero-content">
              <ProfileAvatar
                name={profile.name || "User"}
                avatar={profile.avatar}
                large
              />

              <div className="profile-identity">
                <div className="profile-name-row">
                  <h2>{profile.name || "Kampusly Student"}</h2>
                </div>

                <p className="profile-username">
                  @{profile.username || "student"}
                </p>

                <p className="profile-bio">
                  {profile.bio || "No bio added yet."}
                </p>

                {!ownProfile && (
                  <FollowButton
                    key={profileId}
                    userId={profileId}
                    initialIsFollowing={Boolean(profile.isFollowing)}
                    onFollowChange={handleFollowChange}
                  />
                )}

                {error && (
                  <p className="profile-error-message" role="alert">
                    {error}
                  </p>
                )}
              </div>
            </div>
          </div>

          {vendor && (
            <section className="profile-details-card">
              <div className="profile-section-heading">
                <div>
                  <span className="profile-eyebrow">BUSINESS PROFILE</span>
                  <h2>{vendor.businessName}</h2>
                </div>
              </div>
              <p className="profile-bio">{vendor.description || "No business description has been added."}</p>
              <div className="profile-details-grid">
                {[
                  ["Location", vendor.location],
                  ["Contact", vendor.phone],
                  ["Operating days", vendor.operatingHours?.days || "Not set"],
                  ["Delivery", vendor.deliveryAvailable ? "Available" : "Not listed"],
                ].map(([label, value]) => (
                  <div className="profile-detail-item" key={label}>
                    <span className="profile-detail-label">{label}</span>
                    <p>{value || "Not set"}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="profile-details-card">
            <div className="profile-section-heading">
              <div>
                <span className="profile-eyebrow">CAMPUS ACTIVITY</span>
                <h2>Community profile</h2>
              </div>
            </div>

            <div className="profile-details-grid">
              {[
                ["Posts", profile.postsCount ?? posts.length],
                ["Followers", profile.followersCount ?? 0],
                ["Following", profile.followingCount ?? 0],
              ].map(([label, value]) => (
                <div className="profile-detail-item" key={label}>
                  <div>
                    <span className="profile-detail-label">{label}</span>
                    <p>{value}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="profile-details-card profile-posts-section">
            <div className="profile-section-heading">
              <div>
                <span className="profile-eyebrow">SHARED WITH CAMPUS</span>
                <h2>Posts</h2>
              </div>
            </div>

            {posts.length > 0 ? (
              <div className="profile-post-list">
                {posts.map((post) => (
                  <PublicPost key={post._id} post={post} />
                ))}
              </div>
            ) : (
              <div className="notifications-empty">
                <ImageIcon size={30} />
                <h3>No posts yet</h3>
                <p>This student hasn't shared any posts.</p>
              </div>
            )}
          </section>
        </section>
      </main>
    </div>
  );
}
